import { Prisma } from '../../generated/client';
import type { AdjustmentStrategy, EntryDraft } from '../settlements/closing/adjustment';

export interface ClosingEntryInput {
  requestAmount: Prisma.Decimal;
  /** Difference as computed for the closing: expenses + refunds - request amount. */
  difference: Prisma.Decimal;
  strategy: AdjustmentStrategy;
  accounts: { advance: string; personnel: string; treasury: string };
  /** One item per active expense document, with the account of its expense type. */
  expenses: readonly { account: string; total: Prisma.Decimal }[];
  /** One amount per active refund document. */
  refunds: readonly Prisma.Decimal[];
}

const ZERO = new Prisma.Decimal(0);

/**
 * Entries generated when a settlement is authorized (decision 0002):
 * credit the advance account with the request amount; debit the account of each expense;
 * debit treasury for each refund; and the difference against the personnel account
 * (credit for a reimbursement, debit for a deduction).
 * Errors: throws when the entries do not balance, which would be a bug in the closing.
 */
export function buildClosingEntries(input: ClosingEntryInput): EntryDraft[] {
  const entries: EntryDraft[] = [
    { account: input.accounts.advance, debit: ZERO, credit: input.requestAmount },
    ...input.expenses.map((expense) => ({
      account: expense.account,
      debit: expense.total,
      credit: ZERO,
    })),
    ...input.refunds.map((amount) => ({
      account: input.accounts.treasury,
      debit: amount,
      credit: ZERO,
    })),
  ];
  const personnel = input.strategy.personnelEntry(input.difference, input.accounts.personnel);
  if (personnel) entries.push(personnel);
  assertBalanced(entries);
  return entries;
}

function assertBalanced(entries: readonly EntryDraft[]): void {
  const debit = entries.reduce((sum, entry) => sum.plus(entry.debit), ZERO);
  const credit = entries.reduce((sum, entry) => sum.plus(entry.credit), ZERO);
  if (!debit.equals(credit)) {
    throw new Error(`Unbalanced closing entries: debit ${debit} credit ${credit}`);
  }
}
