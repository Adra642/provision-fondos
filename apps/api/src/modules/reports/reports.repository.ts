import { Injectable } from '@nestjs/common';
import { SettlementStatus } from '@provision/shared';
import type { ReadScope } from '../../auth/read-scope.policy';
import type { Prisma } from '../../generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import { requestScopeWhere } from '../requests/requests.repository';
import { settlementScopeWhere } from '../settlements/settlements.repository';

const requestInclude = {
  requester: { include: { department: true } },
  budgetLine: { include: { breakdown: true } },
} satisfies Prisma.FundsRequestInclude;

const settlementInclude = {
  request: { include: { requester: { include: { department: true } } } },
  adjustment: true,
  lines: {
    include: {
      documentType: true,
      budgetLine: { include: { line: { include: { breakdown: true } } } },
    },
  },
} satisfies Prisma.SettlementInclude;

type ReportRequestRow = Prisma.FundsRequestGetPayload<{ include: typeof requestInclude }>;
export type ReportSettlementRow = Prisma.SettlementGetPayload<{
  include: typeof settlementInclude;
}>;

/** Date range as UTC midnight dates, end inclusive. */
export interface DateRange {
  from?: Date;
  to?: Date;
}

const range = (filter: DateRange) =>
  filter.from || filter.to ? { gte: filter.from, lte: filter.to } : undefined;

/** Repository: read-only queries behind the reports, always filtered by the read scope. */
@Injectable()
export class ReportsRepository {
  constructor(private readonly prisma: PrismaService) {}

  requests(scope: ReadScope, filter: DateRange): Promise<ReportRequestRow[]> {
    return this.prisma.fundsRequest.findMany({
      where: { AND: [requestScopeWhere(scope.requests), { requestDate: range(filter) }] },
      include: requestInclude,
    });
  }

  settlements(scope: ReadScope, filter: DateRange): Promise<ReportSettlementRow[]> {
    const created = range(filter);
    return this.prisma.settlement.findMany({
      where: {
        AND: [
          settlementScopeWhere(scope.settlements),
          created
            ? {
                date: {
                  gte: created.gte,
                  lt: created.lte ? new Date(created.lte.getTime() + 86_400_000) : undefined,
                },
              }
            : {},
        ],
      },
      include: settlementInclude,
    });
  }

  /**
   * Status of the settlement that is not rejected for each request, regardless of who may
   * read it: only the status is used, to tell a delivered request that is still being
   * settled from one that is done.
   */
  async openSettlementStatuses(requestIds: readonly number[]): Promise<Map<number, number>> {
    const rows = await this.prisma.settlement.findMany({
      where: { requestId: { in: [...requestIds] }, status: { not: SettlementStatus.Rejected } },
      select: { requestId: true, status: true },
    });
    return new Map(rows.map((row) => [row.requestId, row.status]));
  }
}
