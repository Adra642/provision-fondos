import { BudgetStatus } from '@provision/shared';
import type { TxClient } from '../workflow/workflow-log';

/** Lines of the department's active budget for the year, ordered, with their names. */
export function activeBudgetLines(db: TxClient, period: number, departmentId: number) {
  return db.departmentBudgetLine.findMany({
    where: { period, departmentId, budget: { status: BudgetStatus.Active } },
    include: { line: { include: { breakdown: true } } },
    orderBy: [{ breakdownId: 'asc' }, { lineId: 'asc' }],
  });
}

/** How a budget line is named to people: its breakdown and itself. */
export function budgetLineLabel(budgetLine: {
  line: { name: string; breakdown: { name: string } };
}): string {
  return `${budgetLine.line.breakdown.name} · ${budgetLine.line.name}`;
}
