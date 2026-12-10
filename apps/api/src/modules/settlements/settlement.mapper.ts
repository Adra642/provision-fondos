import { ClosingResult, type SettlementLineView, type SettlementSummary } from '@provision/shared';
import type { CurrentUser } from '../../auth/auth.types';
import { budgetLineLabel } from '../../common/budget/budget-lines';
import { fullName } from '../../common/people/full-name';
import { toDateString } from '../../common/time/clock';
import type { Prisma } from '../../generated/client';
import { selectAdjustment } from './closing/adjustment';
import { allowedActions, canEditLines, type SettlementFacts } from './settlement-transitions';
import { type LineRow, originOf, type SettlementRow } from './settlements.repository';
import { isOutsideSpendWindow } from './spend-window';

/** What decides who may act on a settlement and in which state. */
export function factsOf(row: SettlementRow): SettlementFacts {
  return {
    status: row.status,
    origin: originOf(row),
    requesterId: row.request.requesterId,
    requesterDepartmentId: row.request.requester.departmentId,
  };
}

/**
 * A settlement as lists show it. Business rule: it is overdue past the deadline while it is
 * still with the requester (decision 0007).
 */
export function toSummary(row: SettlementRow, user: CurrentUser, today: Date): SettlementSummary {
  const department = row.request.requester.department;
  const origin = originOf(row);
  const deadline = row.request.maxSettlementDate;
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
    overdue:
      deadline !== null &&
      canEditLines(row.status, origin) &&
      toDateString(today) > toDateString(deadline),
    allowedActions: allowedActions(user, factsOf(row)),
  };
}

/** How the difference closes under the limit. */
export function closingView(difference: Prisma.Decimal, limit: Prisma.Decimal) {
  const strategy = selectAdjustment(difference, limit);
  return {
    result: strategy?.result ?? ClosingResult.OutOfLimit,
    amount: (strategy ? strategy.amount(difference) : difference.abs()).toFixed(2),
    limit: limit.toFixed(2),
  };
}

/** A document as the detail shows it. */
export function toLineView(line: LineRow, row: SettlementRow): SettlementLineView {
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
          label: budgetLineLabel(line.budgetLine),
        }
      : null,
    expenseTypeId: line.expenseTypeId,
    expenseTypeName: line.expenseType?.name ?? null,
    description: line.description,
    hasReceipt: line.receiptPath !== null,
  };
}
