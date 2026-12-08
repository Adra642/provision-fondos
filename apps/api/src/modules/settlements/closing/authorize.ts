import { UnprocessableEntityException } from '@nestjs/common';
import { LineStatus, ParameterKey, type SettlementAuthorizeInput } from '@provision/shared';
import { Prisma } from '../../../generated/client';
import { buildClosingEntries } from '../../accounting/accounting-entries';
import { computeFigures } from '../settlement-totals';
import type { LineRow, SettlementRow, SettlementsTx } from '../settlements.repository';
import { selectAdjustment } from './adjustment';

interface Target {
  breakdownId: number;
  lineId: number;
}

interface Charge extends Target {
  amount: Prisma.Decimal;
}

const unprocessable = (message: string, details?: object): UnprocessableEntityException =>
  new UnprocessableEntityException(details ? { message, details } : message);

/**
 * The closing rules of an authorization (docs/dominio.md section 4), run inside the
 * transaction of the caller after scope, actor and state were checked:
 * 1. the difference must be within the limit (inclusive);
 * 2. every active expense is assigned to a line of the requester's department budget for
 *    the current year (by default the line chosen in the request);
 * 3. each line must have balance for its charges (an equal balance is valid), taken with
 *    the rows locked in a fixed order;
 * 4. `used` grows, entries and the adjustment are stored.
 * Errors: 422 when the difference is outside the limit, an assignment is invalid or a line
 * has no balance.
 */
export async function closeSettlement(
  tx: SettlementsTx,
  row: SettlementRow,
  input: SettlementAuthorizeInput,
  period: number,
): Promise<void> {
  const departmentId = row.request.requester.departmentId;
  if (departmentId === null) throw unprocessable('The requester has no department');
  const active = row.lines.filter((line) => line.status === LineStatus.Active);
  const expenses = active.filter((line) => !line.documentType.isRefund);
  const refunds = active.filter((line) => line.documentType.isRefund);
  const figures = computeFigures(
    active.map((line) => ({
      status: line.status,
      totalAmount: line.totalAmount,
      isRefund: line.documentType.isRefund,
    })),
    row.request.amount,
  );

  const strategy = await assertWithinLimit(tx, figures.difference);

  const targets = resolveTargets(row, expenses, input);
  const charges = chargesByLine(expenses, targets);
  for (const charge of charges) {
    const key = { period, departmentId, breakdownId: charge.breakdownId, lineId: charge.lineId };
    const budget = await tx.lockBudgetLine(period, departmentId, charge.breakdownId, charge.lineId);
    if (!budget) throw unprocessable('The budget line is not in the department budget');
    const available = budget.allocated.plus(budget.extension).minus(budget.used);
    if (available.lessThan(charge.amount)) {
      throw unprocessable('Insufficient budget balance', {
        available: available.toFixed(2),
        requested: charge.amount.toFixed(2),
        breakdownId: charge.breakdownId,
        lineId: charge.lineId,
      });
    }
    await tx.addUsed(key, charge.amount);
  }
  for (const line of expenses) {
    const target = targets.get(line.lineNumber);
    if (!target) continue;
    await tx.assignLine(row.id, line.lineNumber, {
      period,
      departmentId,
      breakdownId: target.breakdownId,
      lineId: target.lineId,
    });
  }

  const accounts = {
    advance: await tx.stringParameter(ParameterKey.AdvanceAccount),
    personnel: await tx.stringParameter(ParameterKey.PersonnelAccount),
    treasury: await tx.stringParameter(ParameterKey.TreasuryAccount),
  };
  const entries = buildClosingEntries({
    requestAmount: row.request.amount,
    difference: figures.difference,
    strategy,
    accounts,
    expenses: expenses.map((line) => ({ account: accountOf(line), total: line.totalAmount })),
    refunds: refunds.map((line) => line.totalAmount),
  });
  await tx.createEntries(row.id, entries);
  if (strategy.type) {
    await tx.createAdjustment(row.id, strategy.type, strategy.amount(figures.difference));
  }
}

/** Line each active expense is charged to: the assigned one, or the request's own line. */
function resolveTargets(
  row: SettlementRow,
  expenses: readonly LineRow[],
  input: SettlementAuthorizeInput,
): Map<number, Target> {
  const expenseNumbers = new Set(expenses.map((line) => line.lineNumber));
  const chosen = new Map<number, Target>();
  for (const assignment of input.assignments) {
    if (!expenseNumbers.has(assignment.lineNumber)) {
      throw unprocessable('Only active expense documents take a budget line');
    }
    if (chosen.has(assignment.lineNumber)) {
      throw unprocessable('A document is assigned more than once');
    }
    chosen.set(assignment.lineNumber, {
      breakdownId: assignment.breakdownId,
      lineId: assignment.lineId,
    });
  }
  const fallback = { breakdownId: row.request.breakdownId, lineId: row.request.lineId };
  return new Map(
    expenses.map((line) => [line.lineNumber, chosen.get(line.lineNumber) ?? fallback]),
  );
}

/** Total charged to each budget line, in a fixed order so row locks never cross. */
function chargesByLine(expenses: readonly LineRow[], targets: Map<number, Target>): Charge[] {
  const totals = new Map<string, Charge>();
  for (const line of expenses) {
    const target = targets.get(line.lineNumber);
    if (!target) continue;
    const key = `${target.breakdownId}:${target.lineId}`;
    const current = totals.get(key);
    totals.set(key, {
      ...target,
      amount: (current?.amount ?? new Prisma.Decimal(0)).plus(line.totalAmount),
    });
  }
  return [...totals.values()].sort((a, b) => a.breakdownId - b.breakdownId || a.lineId - b.lineId);
}

function accountOf(line: LineRow): string {
  if (!line.expenseType) throw new Error(`Expense document ${line.lineNumber} has no expense type`);
  return line.expenseType.accountCode;
}

/**
 * Business rule: the difference between the documents and the requested amount must stay
 * inside `limite_diferencia` (0 by default: they must match exactly). Checked when the
 * requester submits and again when Control authorizes. Returns how it would be settled.
 * Errors: 422 with the difference and the limit.
 */
export async function assertWithinLimit(tx: SettlementsTx, difference: Prisma.Decimal) {
  const limit = new Prisma.Decimal(await tx.stringParameter(ParameterKey.DifferenceLimit));
  const strategy = selectAdjustment(difference, limit);
  if (!strategy) {
    throw unprocessable('The difference is outside the allowed limit', {
      difference: difference.toFixed(2),
      limit: limit.toFixed(2),
    });
  }
  return strategy;
}
