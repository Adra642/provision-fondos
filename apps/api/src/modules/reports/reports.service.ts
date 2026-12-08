import { Injectable } from '@nestjs/common';
import {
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
import { Prisma } from '../../generated/client';
import { computeFigures } from '../settlements/settlement-totals';
import { type DateRange, type ReportSettlementRow, ReportsRepository } from './reports.repository';

const ZERO = new Prisma.Decimal(0);
const NO_DEPARTMENT = 'Sin departamento';

interface Bucket {
  count: number;
  amount: Prisma.Decimal;
}

/** Adds an amount to the bucket of a key, creating it on first use. */
function add<K>(map: Map<K, Bucket>, key: K, amount: Prisma.Decimal): void {
  const bucket = map.get(key) ?? { count: 0, amount: ZERO };
  map.set(key, { count: bucket.count + 1, amount: bucket.amount.plus(amount) });
}

const fixed = (value: Prisma.Decimal): string => value.toFixed(2);

function toRange(filter: ReportFilter): DateRange {
  return {
    from: filter.from ? new Date(`${filter.from}T00:00:00.000Z`) : undefined,
    to: filter.to ? new Date(`${filter.to}T00:00:00.000Z`) : undefined,
  };
}

/** Expenses of the active documents of a settlement (refunds excluded). */
function expensesOf(row: ReportSettlementRow): Prisma.Decimal {
  return computeFigures(
    row.lines.map((line) => ({
      status: line.status,
      totalAmount: line.totalAmount,
      isRefund: line.documentType.isRefund,
    })),
    row.request.amount,
  ).expenses;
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
    const byStatus = new Map<number, Bucket>();
    const byDepartment = new Map<string, Bucket & { id: number | null }>();
    const byLine = new Map<
      string,
      Bucket & { breakdownId: number; lineId: number; label: string }
    >();
    let total: Bucket = { count: 0, amount: ZERO };
    for (const row of rows) {
      add(byStatus, row.status, row.amount);
      total = { count: total.count + 1, amount: total.amount.plus(row.amount) };
      if (row.status === RequestStatus.Rejected) continue;
      const department = row.requester.department;
      const departmentKey = department?.name ?? NO_DEPARTMENT;
      const current = byDepartment.get(departmentKey) ?? {
        id: department?.id ?? null,
        count: 0,
        amount: ZERO,
      };
      byDepartment.set(departmentKey, {
        ...current,
        count: current.count + 1,
        amount: current.amount.plus(row.amount),
      });
      const lineKey = `${row.breakdownId}:${row.lineId}`;
      const line = byLine.get(lineKey) ?? {
        breakdownId: row.breakdownId,
        lineId: row.lineId,
        label: `${row.budgetLine.breakdown.name} · ${row.budgetLine.name}`,
        count: 0,
        amount: ZERO,
      };
      byLine.set(lineKey, {
        ...line,
        count: line.count + 1,
        amount: line.amount.plus(row.amount),
      });
    }
    return {
      total: { count: total.count, amount: fixed(total.amount) },
      byStatus: [...byStatus].sort(([a], [b]) => a - b).map(([status, v]) => statusRow(status, v)),
      byDepartment: [...byDepartment]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, v]) => ({
          departmentId: v.id,
          name,
          count: v.count,
          amount: fixed(v.amount),
        })),
      byLine: [...byLine.values()]
        .sort((a, b) => a.breakdownId - b.breakdownId || a.lineId - b.lineId)
        .map((v) => ({ ...v, amount: fixed(v.amount) })),
    };
  }

  /**
   * Settlements by status, department and assigned budget line, with the reimbursements and
   * deductions of the authorized ones. Amounts are expenses of the active documents.
   * Rejected settlements are left out of the department grouping.
   */
  async settlements(user: CurrentUser, filter: ReportFilter): Promise<SettlementsReport> {
    const rows = await this.repository.settlements(readScopeFor(user), toRange(filter));
    const byStatus = new Map<number, Bucket>();
    const byDepartment = new Map<string, Bucket & { id: number | null }>();
    const byLine = new Map<
      string,
      Bucket & { breakdownId: number; lineId: number; label: string }
    >();
    let total: Bucket = { count: 0, amount: ZERO };
    const reimbursements: Bucket = { count: 0, amount: ZERO };
    const deductions: Bucket = { count: 0, amount: ZERO };
    for (const row of rows) {
      const expenses = expensesOf(row);
      add(byStatus, row.status, expenses);
      if (row.status !== SettlementStatus.Rejected) {
        const department = row.request.requester.department;
        const key = department?.name ?? NO_DEPARTMENT;
        const current = byDepartment.get(key) ?? {
          id: department?.id ?? null,
          count: 0,
          amount: ZERO,
        };
        byDepartment.set(key, {
          ...current,
          count: current.count + 1,
          amount: current.amount.plus(expenses),
        });
      }
      total = { count: total.count + 1, amount: total.amount.plus(expenses) };
      if (row.status === SettlementStatus.Authorized) this.addAuthorized(row, byLine);
      if (row.adjustment?.type === 'REEMBOLSO') {
        reimbursements.count += 1;
        reimbursements.amount = reimbursements.amount.plus(row.adjustment.amount);
      } else if (row.adjustment?.type === 'DESCUENTO') {
        deductions.count += 1;
        deductions.amount = deductions.amount.plus(row.adjustment.amount);
      }
    }
    return {
      total: { count: total.count, amount: fixed(total.amount) },
      byStatus: [...byStatus].sort(([a], [b]) => a - b).map(([status, v]) => statusRow(status, v)),
      byDepartment: [...byDepartment]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, v]) => ({
          departmentId: v.id,
          name,
          count: v.count,
          amount: fixed(v.amount),
        })),
      byLine: [...byLine.values()]
        .sort((a, b) => a.breakdownId - b.breakdownId || a.lineId - b.lineId)
        .map((v) => ({ ...v, amount: fixed(v.amount) })),
      reimbursements: { count: reimbursements.count, amount: fixed(reimbursements.amount) },
      deductions: { count: deductions.count, amount: fixed(deductions.amount) },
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
    const sum = (values: Prisma.Decimal[]) => values.reduce((a, b) => a.plus(b), ZERO);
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
    const adjusted = (type: string) => {
      const items = executed.filter((row) => row.adjustment?.type === type);
      return {
        count: items.length,
        amount: fixed(sum(items.map((row) => row.adjustment?.amount ?? ZERO))),
      };
    };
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
      reimbursements: adjusted('REEMBOLSO'),
      deductions: adjusted('DESCUENTO'),
    };
  }

  private addAuthorized(
    row: ReportSettlementRow,
    byLine: Map<string, Bucket & { breakdownId: number; lineId: number; label: string }>,
  ): void {
    for (const line of row.lines) {
      if (line.status !== LineStatus.Active || line.documentType.isRefund || !line.budgetLine) {
        continue;
      }
      const key = `${line.budgetLine.breakdownId}:${line.budgetLine.lineId}`;
      const current = byLine.get(key) ?? {
        breakdownId: line.budgetLine.breakdownId,
        lineId: line.budgetLine.lineId,
        label: `${line.budgetLine.line.breakdown.name} · ${line.budgetLine.line.name}`,
        count: 0,
        amount: ZERO,
      };
      byLine.set(key, {
        ...current,
        count: current.count + 1,
        amount: current.amount.plus(line.totalAmount),
      });
    }
  }
}

function statusRow(status: number, bucket: Bucket) {
  return { status, count: bucket.count, amount: fixed(bucket.amount) };
}
