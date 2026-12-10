import { Injectable } from '@nestjs/common';
import {
  AdjustmentType,
  type Dashboard,
  LineStatus,
  type ReportFilter,
  RequestStatus,
  type RequestsReport,
  SettlementStatus,
  type SettlementsReport,
} from '@provision/shared';
import type { CurrentUser } from '../../auth/auth.types';
import { readScopeFor } from '../../auth/read-scope.policy';
import { budgetLineLabel } from '../../common/budget/budget-lines';
import type { Prisma } from '../../generated/client';
import { figuresOfLines } from '../settlements/settlement-totals';
import { fixed, ReportGrouping, sum } from './report-grouping';
import { type DateRange, type ReportSettlementRow, ReportsRepository } from './reports.repository';

function toRange(filter: ReportFilter): DateRange {
  return {
    from: filter.from ? new Date(`${filter.from}T00:00:00.000Z`) : undefined,
    to: filter.to ? new Date(`${filter.to}T00:00:00.000Z`) : undefined,
  };
}

/** Expenses of the active documents of a settlement (refunds excluded). */
function expensesOf(row: ReportSettlementRow): Prisma.Decimal {
  return figuresOfLines(row.lines, row.request.amount).expenses;
}

/** Count and amount of the reimbursements or deductions among the settlements. */
function adjustmentTotal(rows: readonly ReportSettlementRow[], type: AdjustmentType) {
  const amounts = rows.flatMap((row) =>
    row.adjustment?.type === type ? [row.adjustment.amount] : [],
  );
  return { count: amounts.length, amount: fixed(sum(amounts)) };
}

/**
 * Totals and dashboard figures. Every query is limited by the same read scope as the lists
 * (decision 0010), so a person only counts what they may read.
 */
@Injectable()
export class ReportsService {
  constructor(private readonly repository: ReportsRepository) {}

  /**
   * Requests by status, department and chosen budget line. Amounts are request amounts.
   * Rejected requests count in the total and by status, never by department or line.
   */
  async requests(user: CurrentUser, filter: ReportFilter): Promise<RequestsReport> {
    const rows = await this.repository.requests(readScopeFor(user), toRange(filter));
    const grouping = new ReportGrouping();
    for (const row of rows) {
      grouping.addRecord(row.status, row.amount);
      if (row.status === RequestStatus.Rejected) continue;
      grouping.addDepartment(row.requester.department, row.amount);
      const label = budgetLineLabel({ line: row.budgetLine });
      grouping.addLine(row.breakdownId, row.lineId, label, row.amount);
    }
    return grouping.result();
  }

  /**
   * Settlements by status, department and assigned budget line, with the reimbursements and
   * deductions of the authorized ones. Amounts are expenses of the active documents.
   * Rejected settlements are left out of the department grouping.
   */
  async settlements(user: CurrentUser, filter: ReportFilter): Promise<SettlementsReport> {
    const rows = await this.repository.settlements(readScopeFor(user), toRange(filter));
    const grouping = new ReportGrouping();
    for (const row of rows) {
      const expenses = expensesOf(row);
      grouping.addRecord(row.status, expenses);
      if (row.status !== SettlementStatus.Rejected) {
        grouping.addDepartment(row.request.requester.department, expenses);
      }
      if (row.status === SettlementStatus.Authorized) addAssignedLines(grouping, row);
    }
    return {
      ...grouping.result(),
      reimbursements: adjustmentTotal(rows, AdjustmentType.Reimbursement),
      deductions: adjustmentTotal(rows, AdjustmentType.PayrollDeduction),
    };
  }

  /**
   * Dashboard cards (decision 0016): executed = authorized settlements; in progress =
   * requests before delivery plus delivered requests still being settled, and settlements
   * not yet final; observed and rejected by entity; cancelled = cancelled requests.
   */
  async dashboard(user: CurrentUser, filter: ReportFilter): Promise<Dashboard> {
    const scope = readScopeFor(user);
    const range = toRange(filter);
    const [requests, settlements] = await Promise.all([
      this.repository.requests(scope, range),
      this.repository.settlements(scope, range),
    ]);
    const delivered = requests
      .filter((request) => request.status === RequestStatus.Delivered)
      .map((request) => request.id);
    const open = await this.repository.openSettlementStatuses(delivered);

    const inProgressRequests = requests.filter((request) => {
      if (request.status === RequestStatus.Delivered) {
        return open.get(request.id) !== SettlementStatus.Authorized;
      }
      return (
        [RequestStatus.Editing, RequestStatus.Approved, RequestStatus.Authorized] as number[]
      ).includes(request.status);
    });
    const settlementStatus = (status: number) => settlements.filter((row) => row.status === status);
    const executed = settlementStatus(SettlementStatus.Authorized);
    const inFlight = settlements.filter((row) =>
      (
        [
          SettlementStatus.Editing,
          SettlementStatus.Approved,
          SettlementStatus.PendingApproval,
          SettlementStatus.SentToControl,
        ] as number[]
      ).includes(row.status),
    );
    return {
      executed: { settlements: executed.length, amount: fixed(sum(executed.map(expensesOf))) },
      inProgress: {
        requests: inProgressRequests.length,
        settlements: inFlight.length,
        amount: fixed(sum(inProgressRequests.map((request) => request.amount))),
      },
      observed: {
        requests: requests.filter((r) => r.status === RequestStatus.Observed).length,
        settlements: settlementStatus(SettlementStatus.Observed).length,
      },
      cancelled: { requests: requests.filter((r) => r.status === RequestStatus.Cancelled).length },
      rejected: {
        requests: requests.filter((r) => r.status === RequestStatus.Rejected).length,
        settlements: settlementStatus(SettlementStatus.Rejected).length,
      },
      reimbursements: adjustmentTotal(executed, AdjustmentType.Reimbursement),
      deductions: adjustmentTotal(executed, AdjustmentType.PayrollDeduction),
    };
  }
}

/** Budget lines an authorized settlement charged, one entry per expense document. */
function addAssignedLines(grouping: ReportGrouping, row: ReportSettlementRow): void {
  for (const line of row.lines) {
    if (line.status !== LineStatus.Active || line.documentType.isRefund || !line.budgetLine) {
      continue;
    }
    const { breakdownId, lineId } = line.budgetLine;
    grouping.addLine(breakdownId, lineId, budgetLineLabel(line.budgetLine), line.totalAmount);
  }
}
