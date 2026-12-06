import { Injectable } from '@nestjs/common';
import { EntityType } from '@provision/shared';
import type { ReadScope, ScopeClause } from '../../auth/read-scope.policy';
import { Prisma, type PrismaClient } from '../../generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { BudgetLineAmounts } from './budget-availability.policy';

const requestInclude = {
  requester: { include: { department: true } },
  budgetLine: true,
} satisfies Prisma.FundsRequestInclude;

export type RequestRow = Prisma.FundsRequestGetPayload<{ include: typeof requestInclude }>;
type TxClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$extends'
>;

/** Converts the read scope of a person into a Prisma filter for requests. */
export function requestScopeWhere(clauses: ScopeClause[]): Prisma.FundsRequestWhereInput {
  if (clauses.some((clause) => clause.kind === 'all')) return {};
  const conditions: Prisma.FundsRequestWhereInput[] = [];
  for (const clause of clauses) {
    if (clause.kind === 'requester') conditions.push({ requesterId: clause.personId });
    else if (clause.kind === 'department') {
      conditions.push({ requester: { departmentId: clause.departmentId } });
    } else if (clause.kind === 'statuses')
      conditions.push({ status: { in: [...clause.statuses] } });
  }
  return conditions.length === 0 ? { id: { in: [] } } : { OR: conditions };
}

/** Operations that must run inside one database transaction. */
export class RequestsTx {
  constructor(private readonly db: TxClient) {}

  /** Re-reads the request locking its row until the transaction ends. */
  async lock(id: number, scope: ReadScope): Promise<{ row: RequestRow; visible: boolean } | null> {
    await this.db
      .$queryRaw`SELECT 1 FROM solicitud_provision_fondos WHERE id_solicitud_provision_fondos = ${id} FOR UPDATE`;
    const row = await this.db.fundsRequest.findUnique({ where: { id }, include: requestInclude });
    if (!row) return null;
    const visible =
      (await this.db.fundsRequest.count({
        where: { AND: [{ id }, requestScopeWhere(scope.requests)] },
      })) > 0;
    return { row, visible };
  }

  update(id: number, data: Prisma.FundsRequestUncheckedUpdateInput): Promise<unknown> {
    return this.db.fundsRequest.update({ where: { id }, data });
  }

  addHistory(entityId: number, from: number | null, to: number, actorId: number): Promise<unknown> {
    return this.db.statusHistory.create({
      data: { entity: EntityType.Request, entityId, fromStatus: from, toStatus: to, actorId },
    });
  }

  addObservation(entityId: number, authorId: number, text: string): Promise<unknown> {
    return this.db.observation.create({
      data: { entity: EntityType.Request, entityId, authorId, text },
    });
  }

  /** Stores the requester's answer on the latest observation that has none. */
  async replyToLastObservation(entityId: number, reply: string): Promise<void> {
    const last = await this.db.observation.findFirst({
      where: { entity: EntityType.Request, entityId, reply: null },
      orderBy: { id: 'desc' },
    });
    if (last) await this.db.observation.update({ where: { id: last.id }, data: { reply } });
  }

  async budgetLines(period: number, departmentId: number): Promise<BudgetLineAmounts[]> {
    return this.db.departmentBudgetLine.findMany({
      where: { period, departmentId, budget: { status: 0 } },
      select: { allocated: true, extension: true, used: true },
    });
  }

  async intParameter(key: string): Promise<number> {
    const parameter = await this.db.parameter.findUniqueOrThrow({ where: { key } });
    return Number(parameter.value);
  }

  /** Creates the settlement in Editing for a delivered request and logs its first status. */
  async createSettlement(requestId: number, creatorId: number): Promise<number> {
    const settlement = await this.db.settlement.create({ data: { requestId, creatorId } });
    await this.db.statusHistory.create({
      data: {
        entity: EntityType.Settlement,
        entityId: settlement.id,
        fromStatus: null,
        toStatus: 0,
        actorId: creatorId,
      },
    });
    return settlement.id;
  }
}

/** Repository: the only place that reads or writes funds requests. */
@Injectable()
export class RequestsRepository {
  constructor(private readonly prisma: PrismaService) {}

  runInTransaction<T>(work: (tx: RequestsTx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction((client) => work(new RequestsTx(client)), {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
    });
  }

  list(scope: ReadScope): Promise<RequestRow[]> {
    return this.prisma.fundsRequest.findMany({
      where: requestScopeWhere(scope.requests),
      include: requestInclude,
      orderBy: { id: 'desc' },
    });
  }

  findVisible(id: number, scope: ReadScope): Promise<RequestRow | null> {
    return this.prisma.fundsRequest.findFirst({
      where: { AND: [{ id }, requestScopeWhere(scope.requests)] },
      include: requestInclude,
    });
  }

  findById(id: number): Promise<RequestRow | null> {
    return this.prisma.fundsRequest.findUnique({ where: { id }, include: requestInclude });
  }

  create(data: Prisma.FundsRequestUncheckedCreateInput): Promise<RequestRow> {
    return this.prisma.fundsRequest.create({ data, include: requestInclude });
  }

  async detailExtras(id: number) {
    const [history, observations, settlement] = await Promise.all([
      this.prisma.statusHistory.findMany({
        where: { entity: EntityType.Request, entityId: id },
        orderBy: { id: 'asc' },
      }),
      this.prisma.observation.findMany({
        where: { entity: EntityType.Request, entityId: id },
        orderBy: { id: 'asc' },
      }),
      this.prisma.settlement.findFirst({
        where: { requestId: id, status: { not: 4 } },
        select: { id: true },
      }),
    ]);
    const people = await this.prisma.person.findMany({
      where: {
        id: { in: [...history.map((h) => h.actorId), ...observations.map((o) => o.authorId)] },
      },
    });
    return { history, observations, settlementId: settlement?.id ?? null, people };
  }

  /** Department that owns the requester, with its manager, to validate a new request. */
  departmentWithManager(departmentId: number) {
    return this.prisma.department.findUnique({ where: { id: departmentId } });
  }

  budgetLineExists(period: number, departmentId: number, breakdownId: number, lineId: number) {
    return this.prisma.departmentBudgetLine.count({
      where: { period, departmentId, breakdownId, lineId },
    });
  }

  intParameter(key: string): Promise<number> {
    return this.prisma.parameter.findUniqueOrThrow({ where: { key } }).then((p) => Number(p.value));
  }

  lineOptions(period: number, departmentId: number) {
    return this.prisma.departmentBudgetLine.findMany({
      where: { period, departmentId, budget: { status: 0 } },
      include: { line: { include: { breakdown: true } } },
      orderBy: [{ breakdownId: 'asc' }, { lineId: 'asc' }],
    });
  }
}
