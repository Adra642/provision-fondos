import { AdjustmentType, ClosingResult } from '@provision/shared';
import { Prisma } from '../../../generated/client';

/** A line of the closing entry before it is stored. */
export interface EntryDraft {
  account: string;
  debit: Prisma.Decimal;
  credit: Prisma.Decimal;
}

/**
 * How a settlement closes for a given difference (Strategy pattern).
 * Business rule (docs/dominio.md section 4): zero balances; a negative difference within the
 * limit is deducted from payroll; a positive one within the limit is reimbursed.
 */
export interface AdjustmentStrategy {
  readonly result: Exclude<ClosingResult, 'OUT_OF_LIMIT'>;
  /** Stored adjustment type, or null when the settlement balances. */
  readonly type: AdjustmentType | null;
  /** Absolute amount of the adjustment. */
  amount(difference: Prisma.Decimal): Prisma.Decimal;
  /** Entry against the personnel account that balances the closing, or null. */
  personnelEntry(difference: Prisma.Decimal, account: string): EntryDraft | null;
}

const ZERO = new Prisma.Decimal(0);

export const BalancedStrategy: AdjustmentStrategy = {
  result: ClosingResult.Balanced,
  type: null,
  amount: () => ZERO,
  personnelEntry: () => null,
};

export const PayrollDeductionStrategy: AdjustmentStrategy = {
  result: ClosingResult.Deduction,
  type: AdjustmentType.PayrollDeduction,
  amount: (difference) => difference.abs(),
  personnelEntry: (difference, account) => ({
    account,
    debit: difference.abs(),
    credit: ZERO,
  }),
};

export const ReimbursementStrategy: AdjustmentStrategy = {
  result: ClosingResult.Reimbursement,
  type: AdjustmentType.Reimbursement,
  amount: (difference) => difference.abs(),
  personnelEntry: (difference, account) => ({
    account,
    debit: ZERO,
    credit: difference.abs(),
  }),
};

/**
 * Chooses the strategy for the difference, with the limit inclusive on both sides.
 * Returns null when the difference is outside the limit: the settlement cannot be authorized.
 */
export function selectAdjustment(
  difference: Prisma.Decimal,
  limit: Prisma.Decimal,
): AdjustmentStrategy | null {
  if (difference.isZero()) return BalancedStrategy;
  if (difference.abs().greaterThan(limit)) return null;
  return difference.isNegative() ? PayrollDeductionStrategy : ReimbursementStrategy;
}
