import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  ClosingResult,
  LineStatus,
  ObservationOrigin,
  ParameterKey,
  RECEIPT_MAX_BYTES,
  type ReceiptLink,
  type SettlementAction,
  type SettlementAuthorizeInput,
  type SettlementDetail,
  type SettlementLineInput,
  type SettlementLineView,
  type SettlementOptions,
  SettlementStatus,
  type SettlementSummary,
} from '@provision/shared';
import type { CurrentUser } from '../../auth/auth.types';
import { readScopeFor } from '../../auth/read-scope.policy';
import { fullName } from '../../common/people/full-name';
import { Clock, currentPeriod, toDateString, todayInMadrid } from '../../common/time/clock';
import { Prisma } from '../../generated/client';
import { detectReceiptType, extensionFor } from '../storage/file-type';
import { ReceiptStorage } from '../storage/receipt-storage';
import { selectAdjustment } from './closing/adjustment';
import { assertWithinLimit, closeSettlement } from './closing/authorize';
import { computeFigures } from './settlement-totals';
import {
  allowedActions,
  canEditLines,
  isActor,
  resolveTransition,
  type SettlementFacts,
} from './settlement-transitions';
import {
  type LineRow,
  type NewLine,
  originOf,
  type SettlementRow,
  SettlementsRepository,
  type SettlementsTx,
} from './settlements.repository';
import { isOutsideSpendWindow } from './spend-window';

/** A receipt as received from the upload. */
export interface ReceiptUpload {
  buffer: Uint8Array;
}

/**
 * Business rules of the settlement lifecycle and its documents (docs/dominio.md section 3).
 * Every change runs in one transaction that re-reads the row with a lock and checks scope
 * (404), actor (403), state (409) and business rules (422), in that order (decision 0013).
 */
@Injectable()
export class SettlementsService {
  constructor(
    private readonly repository: SettlementsRepository,
    private readonly storage: ReceiptStorage,
    private readonly clock: Clock,
  ) {}

  /** Lists what the person may read; `inbox` keeps only settlements waiting for their action. */
  async list(user: CurrentUser, inbox: boolean): Promise<SettlementSummary[]> {
    const rows = await this.repository.list(readScopeFor(user));
    const summaries = rows.map((row) => this.toSummary(row, user));
    return inbox ? summaries.filter((summary) => summary.allowedActions.length > 0) : summaries;
  }

  /** Errors: 404 when the settlement does not exist or is outside the person's scope. */
  async get(user: CurrentUser, id: number): Promise<SettlementDetail> {
    const row = await this.repository.findVisible(id, readScopeFor(user));
    if (!row) throw new NotFoundException('Settlement not found');
    return this.toDetail(row, user);
  }

  /** Document types and expense types for the document form. */
  async options(): Promise<SettlementOptions> {
    const [documentTypes, expenseTypes] = await Promise.all([
      this.repository.documentTypes(),
      this.repository.activeExpenseTypes(),
    ]);
    return {
      documentTypes: documentTypes.map((type) => ({
        id: type.id,
        name: type.name,
        hasVat: type.hasVat,
        isRefund: type.isRefund,
      })),
      expenseTypes: expenseTypes.map((type) => ({
        id: type.id,
        name: type.name,
        defaultDescription: type.defaultDescription,
      })),
    };
  }

  /**
   * Runs submit, edit, approve, observe, reject, revert, send or return.
   * A rejection opens the next settlement in the same transaction (decision 0004).
   * Errors: 404, 403, 409, and 422 (no active document or difference outside the limit on submit,
   * observation missing).
   */
  async perform(
    user: CurrentUser,
    id: number,
    action: SettlementAction,
    observation?: string,
  ): Promise<SettlementDetail> {
    if (action === 'authorize') throw new UnprocessableEntityException('Use the authorize route');
    const now = this.clock.now();
    await this.repository.runInTransaction(async (tx) => {
      const row = await this.lockVisible(tx, user, id);
      const resolution = resolveTransition(action, user, factsOf(row));
      if (resolution.kind === 'forbidden') throw new ForbiddenException('Not allowed to do this');
      if (resolution.kind === 'wrong-state') {
        throw new ConflictException(`Cannot ${action} a settlement in status ${row.status}`);
      }
      const { transition } = resolution;
      await this.applyRules(tx, row, action, observation);
      if (action === 'observe' && observation) {
        await tx.addObservation(id, user.personId, observation);
      }
      const data: Prisma.SettlementUncheckedUpdateInput = {
        status: transition.to,
        observationOrigin: transition.setsOrigin ?? null,
      };
      if (action === 'approve') Object.assign(data, { approverId: user.personId, approvedAt: now });
      if (action === 'revert') Object.assign(data, { approverId: null, approvedAt: null });
      await tx.update(id, data);
      await tx.addHistory(id, row.status, transition.to, user.personId);
      if (transition.to === SettlementStatus.Rejected) {
        await tx.createNext(row.requestId, row.creatorId);
      }
    });
    return this.afterAction(user, id);
  }

  /**
   * Control de Gestión authorizes a settlement sent to it. In one transaction it assigns
   * the budget lines, checks the difference limit and each line's balance with the rows
   * locked, raises `used`, and stores the adjustment and the accounting entries.
   * Errors: 403 not Control, 404, 409 wrong state, 422 difference outside the limit,
   * invalid assignment or insufficient balance (nothing is stored in that case).
   */
  async authorize(
    user: CurrentUser,
    id: number,
    input: SettlementAuthorizeInput,
  ): Promise<SettlementDetail> {
    const now = this.clock.now();
    await this.repository.runInTransaction(async (tx) => {
      const row = await this.lockVisible(tx, user, id);
      const resolution = resolveTransition('authorize', user, factsOf(row));
      if (resolution.kind === 'forbidden') throw new ForbiddenException('Not allowed to do this');
      if (resolution.kind === 'wrong-state') {
        throw new ConflictException(`Cannot authorize a settlement in status ${row.status}`);
      }
      await closeSettlement(tx, row, input, currentPeriod(now));
      const to = resolution.transition.to;
      await tx.update(id, {
        status: to,
        observationOrigin: null,
        authorizerId: user.personId,
        authorizedAt: now,
      });
      await tx.addHistory(id, row.status, to, user.personId);
    });
    return this.afterAction(user, id);
  }

  /**
   * Detail returned after an action the person just performed. It is read without the
   * scope filter because the action may move the settlement out of the person's scope
   * (the area manager reverting or returning a settlement to Editing).
   */
  private async afterAction(user: CurrentUser, id: number): Promise<SettlementDetail> {
    const row = await this.repository.findById(id);
    if (!row) throw new NotFoundException('Settlement not found');
    return this.toDetail(row, user);
  }

  /**
   * Adds a document. Allowed to the requester in Editing or Observed by the area.
   * Errors: 403, 409 wrong state, 422 when the catalog rules fail (VAT, expense type).
   */
  async addLine(
    user: CurrentUser,
    id: number,
    input: SettlementLineInput,
  ): Promise<SettlementDetail> {
    await this.repository.runInTransaction(async (tx) => {
      await this.lockEditable(tx, user, id);
      await tx.addLine(id, await this.buildLine(tx, input));
    });
    return this.get(user, id);
  }

  /**
   * Removes an active document and its receipt. Rejected documents are never removed.
   * Errors: 403, 404, 409 (wrong state, or the document was rejected).
   */
  async deleteLine(user: CurrentUser, id: number, lineNumber: number): Promise<SettlementDetail> {
    let receiptPath: string | null = null;
    await this.repository.runInTransaction(async (tx) => {
      const row = await this.lockEditable(tx, user, id);
      const line = findLine(row, lineNumber);
      if (line.status === LineStatus.Rejected) {
        throw new ConflictException('A rejected document cannot be removed');
      }
      receiptPath = line.receiptPath;
      await tx.deleteLine(id, lineNumber);
    });
    if (receiptPath) await this.removeQuietly(receiptPath);
    return this.get(user, id);
  }

  /**
   * Stores the receipt of a document, replacing a previous one. The type is detected from
   * the file bytes, not from its name.
   * Errors: 403, 404, 409, 413 over 5 MB, 422 when it is not a PDF, JPG or PNG.
   */
  async uploadReceipt(
    user: CurrentUser,
    id: number,
    lineNumber: number,
    file: ReceiptUpload,
  ): Promise<SettlementDetail> {
    if (file.buffer.byteLength > RECEIPT_MAX_BYTES) {
      throw new PayloadTooLargeException('The receipt exceeds 5 MB');
    }
    const mime = detectReceiptType(file.buffer);
    if (!mime) throw new UnprocessableEntityException('Only PDF, JPG or PNG files are accepted');
    const path = `liquidaciones/${id}/${lineNumber}-${randomUUID()}.${extensionFor(mime)}`;
    let previous: string | null = null;
    let uploaded = false;
    try {
      await this.repository.runInTransaction(async (tx) => {
        const row = await this.lockEditable(tx, user, id);
        const line = findLine(row, lineNumber);
        if (line.status === LineStatus.Rejected) {
          throw new ConflictException('A rejected document cannot change');
        }
        previous = line.receiptPath;
        await this.storage.upload(path, file.buffer, mime);
        uploaded = true;
        await tx.setReceipt(id, lineNumber, path);
      });
    } catch (error) {
      if (uploaded) await this.removeQuietly(path);
      throw error;
    }
    if (previous) await this.removeQuietly(previous);
    return this.get(user, id);
  }

  /**
   * Short-lived link to download a receipt.
   * Errors: 404 when the settlement is outside the person's scope or the document has no receipt.
   */
  async receiptLink(user: CurrentUser, id: number, lineNumber: number): Promise<ReceiptLink> {
    const row = await this.repository.findVisible(id, readScopeFor(user));
    if (!row) throw new NotFoundException('Settlement not found');
    const line = row.lines.find((entry) => entry.lineNumber === lineNumber);
    if (!line?.receiptPath) throw new NotFoundException('The document has no receipt');
    return { url: await this.storage.signedUrl(line.receiptPath) };
  }

  /**
   * Control de Gestión rejects one document while the settlement is Sent to Control
   * (decision 0003). It is irreversible and the document leaves every calculation.
   * Errors: 403 not Control, 404, 409 wrong state or already rejected.
   */
  async rejectLine(user: CurrentUser, id: number, lineNumber: number): Promise<SettlementDetail> {
    await this.repository.runInTransaction(async (tx) => {
      const row = await this.lockVisible(tx, user, id);
      if (!isActor('CONTROL', user, factsOf(row))) throw new ForbiddenException('Not allowed');
      if (row.status !== SettlementStatus.SentToControl) {
        throw new ConflictException('Documents are rejected only while sent to Control');
      }
      const line = findLine(row, lineNumber);
      if (line.status === LineStatus.Rejected) {
        throw new ConflictException('The document is already rejected');
      }
      await tx.rejectLine(id, lineNumber);
    });
    return this.get(user, id);
  }

  private async lockVisible(
    tx: SettlementsTx,
    user: CurrentUser,
    id: number,
  ): Promise<SettlementRow> {
    const locked = await tx.lock(id, readScopeFor(user));
    if (!locked?.visible) throw new NotFoundException('Settlement not found');
    return locked.row;
  }

  /** Locks the settlement and checks that the person may edit its documents now. */
  private async lockEditable(
    tx: SettlementsTx,
    user: CurrentUser,
    id: number,
  ): Promise<SettlementRow> {
    const row = await this.lockVisible(tx, user, id);
    if (!isActor('REQUESTER', user, factsOf(row))) throw new ForbiddenException('Not allowed');
    if (!canEditLines(row.status, originOf(row))) {
      throw new ConflictException('Documents can only change while editing');
    }
    return row;
  }

  private async applyRules(
    tx: SettlementsTx,
    row: SettlementRow,
    action: SettlementAction,
    observation: string | undefined,
  ): Promise<void> {
    if (action === 'submit') await this.assertSubmittable(tx, row);
    if (action === 'observe' && !observation) {
      throw new UnprocessableEntityException('Observation is required');
    }
  }

  private async assertSubmittable(tx: SettlementsTx, row: SettlementRow): Promise<void> {
    if ((await tx.countActiveLines(row.id)) === 0) {
      throw new UnprocessableEntityException('Add at least one document before submitting');
    }
    await assertWithinLimit(tx, figuresOf(row).difference);
  }

  private async buildLine(tx: SettlementsTx, input: SettlementLineInput): Promise<NewLine> {
    const documentType = await tx.documentType(input.documentTypeId);
    if (!documentType) throw new UnprocessableEntityException('Unknown document type');
    const total = new Prisma.Decimal(input.totalAmount);
    const vat = new Prisma.Decimal(input.vatAmount);
    if (vat.greaterThan(total)) throw new UnprocessableEntityException('VAT exceeds the total');
    if (!documentType.hasVat && vat.greaterThan(0)) {
      throw new UnprocessableEntityException('This document type carries no VAT');
    }
    let expenseTypeId: number | null = null;
    let defaultDescription: string | null = null;
    if (!documentType.isRefund) {
      if (!input.expenseTypeId) {
        throw new UnprocessableEntityException('The expense type is required');
      }
      const expenseType = await tx.expenseType(input.expenseTypeId);
      if (!expenseType?.active) throw new UnprocessableEntityException('Unknown expense type');
      expenseTypeId = expenseType.id;
      defaultDescription = expenseType.defaultDescription;
    }
    return {
      documentTypeId: documentType.id,
      documentNumber: input.documentNumber,
      documentDate: new Date(input.documentDate),
      totalAmount: total.toFixed(2),
      vatAmount: vat.toFixed(2),
      expenseTypeId,
      description: input.description?.trim() || defaultDescription,
    };
  }

  private async removeQuietly(path: string): Promise<void> {
    try {
      await this.storage.remove(path);
    } catch {
      // A leftover file is harmless: it is private and no document points to it.
    }
  }

  private toSummary(row: SettlementRow, user: CurrentUser): SettlementSummary {
    const department = row.request.requester.department;
    const origin = originOf(row);
    return {
      id: row.id,
      requestId: row.requestId,
      requestTitle: row.request.title,
      status: row.status,
      requestAmount: row.request.amount.toFixed(2),
      observationOrigin: origin,
      requester: { id: row.request.requesterId, name: fullName(row.request.requester) },
      department: department ? { id: department.id, name: department.name } : null,
      date: toDateString(row.date),
      overdue: this.isOverdue(row, origin),
      allowedActions: allowedActions(user, factsOf(row)),
    };
  }

  /** Past the deadline while the settlement is still with the requester (decision 0007). */
  private isOverdue(row: SettlementRow, origin: ObservationOrigin | null): boolean {
    if (!row.request.maxSettlementDate || !canEditLines(row.status, origin)) return false;
    const today = toDateString(todayInMadrid(this.clock.now()));
    return today > toDateString(row.request.maxSettlementDate);
  }

  /** Budget lines Control may assign, only for the person who can authorize now. */
  private async assignmentLines(
    row: SettlementRow,
    actions: readonly SettlementAction[],
  ): Promise<SettlementDetail['assignmentLines']> {
    const departmentId = row.request.requester.departmentId;
    if (!actions.includes('authorize') || departmentId === null) return [];
    const lines = await this.repository.budgetLineOptions(
      currentPeriod(this.clock.now()),
      departmentId,
    );
    return lines.map((line) => ({
      breakdownId: line.breakdownId,
      lineId: line.lineId,
      label: `${line.line.breakdown.name} · ${line.line.name}`,
      available: line.allocated.plus(line.extension).minus(line.used).toFixed(2),
    }));
  }

  private async toDetail(row: SettlementRow, user: CurrentUser): Promise<SettlementDetail> {
    const extras = await this.repository.detailExtras(row.id);
    const names = new Map(extras.people.map((person) => [person.id, fullName(person)]));
    const date = (value: Date | null) => (value ? toDateString(value) : null);
    const figures = figuresOf(row);
    const summary = this.toSummary(row, user);
    const limit = new Prisma.Decimal(
      await this.repository.stringParameter(ParameterKey.DifferenceLimit),
    );
    return {
      ...summary,
      maxSpendDate: date(row.request.maxSpendDate),
      maxSettlementDate: date(row.request.maxSettlementDate),
      canEditLines:
        canEditLines(row.status, originOf(row)) && isActor('REQUESTER', user, factsOf(row)),
      lines: row.lines.map((line) => toLineView(line, row)),
      totals: {
        expenses: figures.expenses.toFixed(2),
        refunds: figures.refunds.toFixed(2),
        requestAmount: row.request.amount.toFixed(2),
        difference: figures.difference.toFixed(2),
      },
      closing: closingView(figures.difference, limit),
      entries:
        row.status === SettlementStatus.Authorized
          ? (await this.repository.entries(row.id)).map((entry) => ({
              account: entry.account,
              debit: entry.debit.toFixed(2),
              credit: entry.credit.toFixed(2),
            }))
          : [],
      assignmentLines: await this.assignmentLines(row, summary.allowedActions),
      history: extras.history.map((entry) => ({
        id: entry.id,
        fromStatus: entry.fromStatus,
        toStatus: entry.toStatus,
        actor: names.get(entry.actorId) ?? '',
        at: entry.createdAt.toISOString(),
      })),
      observations: extras.observations.map((entry) => ({
        id: entry.id,
        author: names.get(entry.authorId) ?? '',
        text: entry.text,
        at: entry.createdAt.toISOString(),
      })),
    };
  }
}

function figuresOf(row: SettlementRow) {
  return computeFigures(
    row.lines.map((line) => ({
      status: line.status,
      totalAmount: line.totalAmount,
      isRefund: line.documentType.isRefund,
    })),
    row.request.amount,
  );
}

function closingView(difference: Prisma.Decimal, limit: Prisma.Decimal) {
  const strategy = selectAdjustment(difference, limit);
  return {
    result: strategy?.result ?? ClosingResult.OutOfLimit,
    amount: (strategy ? strategy.amount(difference) : difference.abs()).toFixed(2),
    limit: limit.toFixed(2),
  };
}

function factsOf(row: SettlementRow): SettlementFacts {
  return {
    status: row.status,
    origin: originOf(row),
    requesterId: row.request.requesterId,
    requesterDepartmentId: row.request.requester.departmentId,
  };
}

function findLine(row: SettlementRow, lineNumber: number): LineRow {
  const line = row.lines.find((entry) => entry.lineNumber === lineNumber);
  if (!line) throw new NotFoundException('Document not found');
  return line;
}

function toLineView(line: LineRow, row: SettlementRow): SettlementLineView {
  return {
    lineNumber: line.lineNumber,
    documentTypeId: line.documentTypeId,
    documentTypeName: line.documentType.name,
    isRefund: line.documentType.isRefund,
    documentNumber: line.documentNumber,
    documentDate: toDateString(line.documentDate),
    outsideWindow: isOutsideSpendWindow(
      line.documentDate,
      row.request.deliveryDate,
      row.request.maxSpendDate,
    ),
    totalAmount: line.totalAmount.toFixed(2),
    vatAmount: line.vatAmount.toFixed(2),
    status: line.status,
    budget: line.budgetLine
      ? {
          breakdownId: line.budgetLine.breakdownId,
          lineId: line.budgetLine.lineId,
          label: `${line.budgetLine.line.breakdown.name} · ${line.budgetLine.line.name}`,
        }
      : null,
    expenseTypeId: line.expenseTypeId,
    expenseTypeName: line.expenseType?.name ?? null,
    description: line.description,
    hasReceipt: line.receiptPath !== null,
  };
}
