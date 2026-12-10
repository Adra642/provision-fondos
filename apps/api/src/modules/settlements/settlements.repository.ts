import { Injectable } from '@nestjs/common';
import { BudgetStatus, EntityType, type ObservationOrigin } from '@provision/shared';
import type { ReadScope, ScopeClause } from '../../auth/read-scope.policy';
import { Prisma, type PrismaClient } from '../../generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { EntryDraft } from './closing/adjustment';

const settlementInclude = {
  request: { include: { requester: { include: { department: true } } } },
  lines: {
    include: {
      documentType: true,
      expenseType: true,
      budgetLine: { include: { line: { include: { breakdown: true } } } },
    },
    orderBy: { lineNumber: 'asc' },
  },
} satisfies Prisma.SettlementInclude;

export type SettlementRow = Prisma.SettlementGetPayload<{ include: typeof settlementInclude }>;
export type LineRow = SettlementRow['lines'][number];
type TxClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$extends'
>;

/** Converts the read scope of a person into a Prisma filter for settlements. */
export function settlementScopeWhere(clauses: ScopeClause[]): Prisma.SettlementWhereInput {
  if (clauses.some((clause) => clause.kind === 'all')) return {};
  const conditions: Prisma.SettlementWhereInput[] = [];
  for (const clause of clauses) {
    if (clause.kind === 'requester') {
      conditions.push({ request: { requesterId: clause.personId } });
    } else if (clause.kind === 'department') {
      conditions.push({
        request: { requester: { departmentId: clause.departmentId } },
        ...(clause.excludeStatuses && { status: { notIn: [...clause.excludeStatuses] } }),
      });
    } else if (clause.kind === 'statuses') {
      conditions.push({ status: { in: [...clause.statuses] } });
    } else if (clause.kind === 'origin') {
      conditions.push({
        status: { in: [...clause.statuses] },
        observationOrigin: clause.origin,
      });
    }
  }
  return conditions.length === 0 ? { id: { in: [] } } : { OR: conditions };
}

/** Data of a document to insert. */
export interface NewLine {
  documentTypeId: number;
  documentNumber: string;
  documentDate: Date;
  totalAmount: string;
  vatAmount: string;
  expenseTypeId: number | null;
  description: string | null;
}

/** Operations that must run inside one database transaction. */
export class SettlementsTx {
  constructor(private readonly db: TxClient) {}

  /** Re-reads the settlement locking its row until the transaction ends. */
  async lock(
    id: number,
    scope: ReadScope,
  ): Promise<{ row: SettlementRow; visible: boolean } | null> {
    await this.db
      .$queryRaw`SELECT 1 FROM liquidacion_provision_fondos WHERE id_liquidacion_provision_fondos = ${id} FOR UPDATE`;
    const row = await this.db.settlement.findUnique({ where: { id }, include: settlementInclude });
    if (!row) return null;
    const visible =
      (await this.db.settlement.count({
        where: { AND: [{ id }, settlementScopeWhere(scope.settlements)] },
      })) > 0;
    return { row, visible };
  }

  update(id: number, data: Prisma.SettlementUncheckedUpdateInput): Promise<unknown> {
    return this.db.settlement.update({ where: { id }, data });
  }

  addHistory(entityId: number, from: number | null, to: number, actorId: number): Promise<unknown> {
    return this.db.statusHistory.create({
      data: { entity: EntityType.Settlement, entityId, fromStatus: from, toStatus: to, actorId },
    });
  }

  addObservation(entityId: number, authorId: number, text: string): Promise<unknown> {
    return this.db.observation.create({
      data: { entity: EntityType.Settlement, entityId, authorId, text },
    });
  }

  /**
   * Opens the next settlement in Editing after a rejection (decision 0004) and logs its
   * first status. The previous one must already be Rejected or the unique index fails.
   */
  async createNext(requestId: number, creatorId: number): Promise<number> {
    const settlement = await this.db.settlement.create({ data: { requestId, creatorId } });
    await this.addHistory(settlement.id, null, 0, creatorId);
    return settlement.id;
  }

  /** Adds a document with the next line number. The settlement row is already locked. */
  async addLine(settlementId: number, line: NewLine): Promise<number> {
    const last = await this.db.settlementLine.aggregate({
      where: { settlementId },
      _max: { lineNumber: true },
    });
    const lineNumber = (last._max.lineNumber ?? 0) + 1;
    await this.db.settlementLine.create({ data: { settlementId, lineNumber, ...line } });
    return lineNumber;
  }

  deleteLine(settlementId: number, lineNumber: number): Promise<unknown> {
    return this.db.settlementLine.delete({
      where: { settlementId_lineNumber: { settlementId, lineNumber } },
    });
  }

  setReceipt(settlementId: number, lineNumber: number, receiptPath: string): Promise<unknown> {
    return this.db.settlementLine.update({
      where: { settlementId_lineNumber: { settlementId, lineNumber } },
      data: { receiptPath },
    });
  }

  rejectLine(settlementId: number, lineNumber: number): Promise<unknown> {
    return this.db.settlementLine.update({
      where: { settlementId_lineNumber: { settlementId, lineNumber } },
      data: { status: 1 },
    });
  }

  /** Value of a text parameter. Errors: rejects when the parameter does not exist. */
  async stringParameter(key: string): Promise<string> {
    const parameter = await this.db.parameter.findUniqueOrThrow({ where: { key } });
    return parameter.value;
  }

  /**
   * Locks the budget line of an active department budget until the transaction ends and
   * returns it, or null when the line is not in that budget. Callers lock in a fixed order
   * (period, department, breakdown, line) so concurrent closings cannot deadlock.
   */
  async lockBudgetLine(period: number, departmentId: number, breakdownId: number, lineId: number) {
    await this.db.$queryRaw`SELECT 1 FROM departamento_lineas_presupuestaria
      WHERE num_periodo = ${period} AND id_departamento = ${departmentId}
        AND id_desglose_presupuestario = ${breakdownId} AND id_linea_presupuestaria = ${lineId}
      FOR UPDATE`;
    return this.db.departmentBudgetLine.findFirst({
      where: { period, departmentId, breakdownId, lineId, budget: { status: BudgetStatus.Active } },
    });
  }

  addUsed(
    key: { period: number; departmentId: number; breakdownId: number; lineId: number },
    amount: Prisma.Decimal,
  ): Promise<unknown> {
    return this.db.departmentBudgetLine.update({
      where: { period_departmentId_breakdownId_lineId: key },
      data: { used: { increment: amount } },
    });
  }

  assignLine(
    settlementId: number,
    lineNumber: number,
    target: { period: number; departmentId: number; breakdownId: number; lineId: number },
  ): Promise<unknown> {
    return this.db.settlementLine.update({
      where: { settlementId_lineNumber: { settlementId, lineNumber } },
      data: {
        period: target.period,
        departmentId: target.departmentId,
        breakdownId: target.breakdownId,
        budgetLineId: target.lineId,
      },
    });
  }

  async createEntries(settlementId: number, entries: readonly EntryDraft[]): Promise<void> {
    await this.db.accountingEntry.createMany({
      data: entries.map((entry) => ({
        settlementId,
        account: entry.account,
        debit: entry.debit,
        credit: entry.credit,
      })),
    });
  }

  createAdjustment(settlementId: number, type: string, amount: Prisma.Decimal): Promise<unknown> {
    return this.db.settlementAdjustment.create({ data: { settlementId, type, amount } });
  }

  countActiveLines(settlementId: number): Promise<number> {
    return this.db.settlementLine.count({ where: { settlementId, status: 0 } });
  }

  documentType(id: number) {
    return this.db.documentType.findUnique({ where: { id } });
  }

  expenseType(id: number) {
    return this.db.expenseType.findUnique({ where: { id } });
  }
}

/** Repository: the only place that reads or writes settlements. */
@Injectable()
export class SettlementsRepository {
  constructor(private readonly prisma: PrismaService) {}

  runInTransaction<T>(work: (tx: SettlementsTx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction((client) => work(new SettlementsTx(client)), {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
    });
  }

  list(scope: ReadScope): Promise<SettlementRow[]> {
    return this.prisma.settlement.findMany({
      where: settlementScopeWhere(scope.settlements),
      include: settlementInclude,
      orderBy: { id: 'desc' },
    });
  }

  findVisible(id: number, scope: ReadScope): Promise<SettlementRow | null> {
    return this.prisma.settlement.findFirst({
      where: { AND: [{ id }, settlementScopeWhere(scope.settlements)] },
      include: settlementInclude,
    });
  }

  findById(id: number): Promise<SettlementRow | null> {
    return this.prisma.settlement.findUnique({ where: { id }, include: settlementInclude });
  }

  async detailExtras(id: number) {
    const [history, observations] = await Promise.all([
      this.prisma.statusHistory.findMany({
        where: { entity: EntityType.Settlement, entityId: id },
        orderBy: { id: 'asc' },
      }),
      this.prisma.observation.findMany({
        where: { entity: EntityType.Settlement, entityId: id },
        orderBy: { id: 'asc' },
      }),
    ]);
    const people = await this.prisma.person.findMany({
      where: {
        id: { in: [...history.map((h) => h.actorId), ...observations.map((o) => o.authorId)] },
      },
    });
    return { history, observations, people };
  }

  stringParameter(key: string): Promise<string> {
    return this.prisma.parameter.findUniqueOrThrow({ where: { key } }).then((p) => p.value);
  }

  entries(settlementId: number) {
    return this.prisma.accountingEntry.findMany({
      where: { settlementId },
      orderBy: { id: 'asc' },
    });
  }

  /** Budget lines of the department for the year, with the data to show the free balance. */
  budgetLineOptions(period: number, departmentId: number) {
    return this.prisma.departmentBudgetLine.findMany({
      where: { period, departmentId, budget: { status: BudgetStatus.Active } },
      include: { line: { include: { breakdown: true } } },
      orderBy: [{ breakdownId: 'asc' }, { lineId: 'asc' }],
    });
  }

  documentTypes() {
    return this.prisma.documentType.findMany({ orderBy: { id: 'asc' } });
  }

  activeExpenseTypes() {
    return this.prisma.expenseType.findMany({ where: { active: true }, orderBy: { name: 'asc' } });
  }
}

/** Origin as stored in the database column, narrowed to the shared type. */
export function originOf(row: { observationOrigin: string | null }): ObservationOrigin | null {
  return row.observationOrigin === 'AREA' || row.observationOrigin === 'CONTROL'
    ? row.observationOrigin
    : null;
}
