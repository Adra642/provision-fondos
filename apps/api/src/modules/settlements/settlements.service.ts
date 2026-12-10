import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  LineStatus,
  ParameterKey,
  type ReceiptLink,
  type SettlementAction,
  type SettlementAuthorizeInput,
  type SettlementDetail,
  type SettlementLineInput,
  type SettlementOptions,
  SettlementStatus,
  type SettlementSummary,
} from '@provision/shared';
import type { CurrentUser } from '../../auth/auth.types';
import { readScopeFor } from '../../auth/read-scope.policy';
import { budgetLineLabel } from '../../common/budget/budget-lines';
import { Clock, currentPeriod, toDateString, todayInMadrid } from '../../common/time/clock';
import { isActor } from '../../common/workflow/actors';
import { Prisma } from '../../generated/client';
import { availableOf } from '../requests/budget-availability.policy';
import { detectReceiptType, extensionFor } from '../storage/file-type';
import { ReceiptStorage } from '../storage/receipt-storage';
import { assertWithinLimit, closeSettlement } from './closing/authorize';
import { closingView, factsOf, toLineView, toSummary } from './settlement.mapper';
import { figuresOfLines } from './settlement-totals';
import { canEditLines, resolveTransition } from './settlement-transitions';
import {
  type LineRow,
  type NewLine,
  originOf,
  type SettlementRow,
  SettlementsRepository,
  type SettlementsTx,
} from './settlements.repository';

/** A receipt as received from the upload. */
interface ReceiptUpload {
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
    const summaries = rows.map((row) => this.summaryOf(row, user));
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
      const { row, transition } = await this.lockForTransition(tx, user, id, action);
      if (action === 'submit') await this.assertSubmittable(tx, row);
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
      const { row, transition } = await this.lockForTransition(tx, user, id, 'authorize');
      await closeSettlement(tx, row, input, currentPeriod(now));
      await tx.update(id, {
        status: transition.to,
        observationOrigin: null,
        authorizerId: user.personId,
        authorizedAt: now,
      });
      await tx.addHistory(id, row.status, transition.to, user.personId);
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
   * Errors: 403, 404, 409, 422 when no file is sent or it is not a PDF, JPG or PNG.
   */
  async uploadReceipt(
    user: CurrentUser,
    id: number,
    lineNumber: number,
    file: ReceiptUpload | undefined,
  ): Promise<SettlementDetail> {
    if (!file) throw new UnprocessableEntityException('Send the receipt in the "file" field');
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

  /** Locks the settlement and picks the transition: 404, then 403, then 409. */
  private async lockForTransition(
    tx: SettlementsTx,
    user: CurrentUser,
    id: number,
    action: SettlementAction,
  ) {
    const row = await this.lockVisible(tx, user, id);
    const resolution = resolveTransition(action, user, factsOf(row));
    if (resolution.kind === 'forbidden') throw new ForbiddenException('Not allowed to do this');
    if (resolution.kind === 'wrong-state') {
      throw new ConflictException(`Cannot ${action} a settlement in status ${row.status}`);
    }
    return { row, transition: resolution.transition };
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

  private async assertSubmittable(tx: SettlementsTx, row: SettlementRow): Promise<void> {
    if ((await tx.countActiveLines(row.id)) === 0) {
      throw new UnprocessableEntityException('Add at least one document before submitting');
    }
    await assertWithinLimit(tx, figuresOfLines(row.lines, row.request.amount).difference);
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

  private summaryOf(row: SettlementRow, user: CurrentUser): SettlementSummary {
    return toSummary(row, user, todayInMadrid(this.clock.now()));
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
      label: budgetLineLabel(line),
      available: availableOf(line).toFixed(2),
    }));
  }

  private async toDetail(row: SettlementRow, user: CurrentUser): Promise<SettlementDetail> {
    const log = await this.repository.timeline(row.id);
    const date = (value: Date | null) => (value ? toDateString(value) : null);
    const figures = figuresOfLines(row.lines, row.request.amount);
    const summary = this.summaryOf(row, user);
    const limit = new Prisma.Decimal(await this.repository.parameter(ParameterKey.DifferenceLimit));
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
      history: log.history,
      // Settlement observations take no reply.
      observations: log.observations.map(({ reply: _, ...entry }) => entry),
    };
  }
}

function findLine(row: SettlementRow, lineNumber: number): LineRow {
  const line = row.lines.find((entry) => entry.lineNumber === lineNumber);
  if (!line) throw new NotFoundException('Document not found');
  return line;
}
