import { Injectable } from '@nestjs/common';
import {
  BudgetStatus,
  EntityType,
  type ParameterKey,
  RequestStatus,
  SettlementStatus,
} from '@provision/shared';
import type { ReadScope, ScopeClause } from '../../auth/read-scope.policy';
import { activeBudgetLines } from '../../common/budget/budget-lines';
import { readParameter } from '../../common/parameters/read-parameter';
import {
  addHistory,
  addObservation,
  openSettlement,
  runReadCommitted,
  type TxClient,
  timeline,
} from '../../common/workflow/workflow-log';
import type { Prisma } from '../../generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { BudgetLineAmounts } from './budget-availability.policy';

const requestInclude = {
  requester: { include: { department: true } },
  budgetLine: true,
} satisfies Prisma.FundsRequestInclude;

export type RequestRow = Prisma.FundsRequestGetPayload<{ include: typeof requestInclude }>;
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

  /** Inserts a request in Editing and logs its first status. */
  async create(data: Prisma.FundsRequestUncheckedCreateInput): Promise<RequestRow> {
    const row = await this.db.fundsRequest.create({ data, include: requestInclude });
    await this.addHistory(row.id, null, RequestStatus.Editing, data.requesterId);
    return row;
  }

  addHistory(entityId: number, from: number | null, to: number, actorId: number): Promise<unknown> {
    return addHistory(this.db, EntityType.Request, entityId, from, to, actorId);
  }

  addObservation(entityId: number, authorId: number, text: string): Promise<unknown> {
    return addObservation(this.db, EntityType.Request, entityId, authorId, text);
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
      where: { period, departmentId, budget: { status: BudgetStatus.Active } },
      select: { allocated: true, extension: true, used: true },
    });
  }

  async intParameter(key: ParameterKey): Promise<number> {
    return Number(await readParameter(this.db, key));
  }

  /** Creates the settlement of a delivered request. */
  createSettlement(requestId: number, creatorId: number): Promise<number> {
    return openSettlement(this.db, requestId, creatorId);
  }
}

/** Repository: the only place that reads or writes funds requests. */
@Injectable()
export class RequestsRepository {
  constructor(private readonly prisma: PrismaService) {}

  runInTransaction<T>(work: (tx: RequestsTx) => Promise<T>): Promise<T> {
    return runReadCommitted(this.prisma, (client) => work(new RequestsTx(client)));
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

  /** Timeline of the request and the settlement it has open, if any. */
  async detailExtras(id: number) {
    const [log, settlement] = await Promise.all([
      timeline(this.prisma, EntityType.Request, id),
      this.prisma.settlement.findFirst({
        where: { requestId: id, status: { not: SettlementStatus.Rejected } },
        select: { id: true },
      }),
    ]);
    return { ...log, settlementId: settlement?.id ?? null };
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

  async intParameter(key: ParameterKey): Promise<number> {
    return Number(await readParameter(this.prisma, key));
  }

  lineOptions(period: number, departmentId: number) {
    return activeBudgetLines(this.prisma, period, departmentId);
  }
}
