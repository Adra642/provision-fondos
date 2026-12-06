import { Prisma } from '../../generated/client';

/** A budget line with the three amounts that define its balance. */
export interface BudgetLineAmounts {
  allocated: Prisma.Decimal;
  extension: Prisma.Decimal;
  used: Prisma.Decimal;
}

export interface BudgetAvailability {
  sufficient: boolean;
  available: Prisma.Decimal;
}

/**
 * Single place that decides whether a request can be authorized (decision 0001).
 * Business rule: the sum of (allocated + extension - used) over the department's active
 * lines of the current year must be greater than or equal to the amount.
 */
export class BudgetAvailabilityPolicy {
  check(amount: Prisma.Decimal, lines: readonly BudgetLineAmounts[]): BudgetAvailability {
    const available = lines.reduce(
      (total, line) => total.add(line.allocated).add(line.extension).sub(line.used),
      new Prisma.Decimal(0),
    );
    return { sufficient: available.greaterThanOrEqualTo(amount), available };
  }
}
