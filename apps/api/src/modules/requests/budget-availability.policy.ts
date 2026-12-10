import { Prisma } from '../../generated/client';

/** A budget line with the three amounts that define its balance. */
export interface BudgetLineAmounts {
  allocated: Prisma.Decimal;
  extension: Prisma.Decimal;
  used: Prisma.Decimal;
}

interface BudgetAvailability {
  sufficient: boolean;
  available: Prisma.Decimal;
}

/** Free balance of a line: allocated + extension - used. */
export function availableOf(line: BudgetLineAmounts): Prisma.Decimal {
  return line.allocated.plus(line.extension).minus(line.used);
}

/**
 * Single place that decides whether a request can be authorized (decision 0001).
 * Business rule: the sum of (allocated + extension - used) over the department's active
 * lines of the current year must be greater than or equal to the amount.
 */
export class BudgetAvailabilityPolicy {
  check(amount: Prisma.Decimal, lines: readonly BudgetLineAmounts[]): BudgetAvailability {
    const available = lines.reduce(
      (total, line) => total.add(availableOf(line)),
      new Prisma.Decimal(0),
    );
    return { sufficient: available.greaterThanOrEqualTo(amount), available };
  }
}
