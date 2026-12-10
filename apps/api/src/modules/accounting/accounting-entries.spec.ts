import { describe, expect, it } from 'vitest';
import { Prisma } from '../../generated/client';
import {
  BalancedStrategy,
  PayrollDeductionStrategy,
  ReimbursementStrategy,
} from '../settlements/closing/adjustment';
import { buildClosingEntries } from './accounting-entries';

const D = (value: string) => new Prisma.Decimal(value);
const accounts = { advance: '4070', personnel: '4650', treasury: '5700' };

const build = (
  difference: string,
  strategy: Parameters<typeof buildClosingEntries>[0]['strategy'],
  expenses: [string, string][],
  refunds: string[],
  requestAmount = '300',
) =>
  buildClosingEntries({
    requestAmount: D(requestAmount),
    difference: D(difference),
    strategy,
    accounts,
    expenses: expenses.map(([account, total]) => ({ account, total: D(total) })),
    refunds: refunds.map(D),
  }).map((e) => [e.account, e.debit.toFixed(2), e.credit.toFixed(2)]);

describe('buildClosingEntries', () => {
  it('balances without a personnel entry when the settlement balances', () => {
    expect(
      build(
        '0',
        BalancedStrategy,
        [
          ['6240', '250'],
          ['6290', '30'],
        ],
        ['20'],
      ),
    ).toEqual([
      ['4070', '0.00', '300.00'],
      ['6240', '250.00', '0.00'],
      ['6290', '30.00', '0.00'],
      ['5700', '20.00', '0.00'],
    ]);
  });

  it('credits personnel for a reimbursement', () => {
    expect(build('50', ReimbursementStrategy, [['6240', '350']], [])).toEqual([
      ['4070', '0.00', '300.00'],
      ['6240', '350.00', '0.00'],
      ['4650', '0.00', '50.00'],
    ]);
  });

  it('debits personnel for a payroll deduction', () => {
    expect(build('-40.5', PayrollDeductionStrategy, [['6240', '209.5']], ['50'])).toEqual([
      ['4070', '0.00', '300.00'],
      ['6240', '209.50', '0.00'],
      ['5700', '50.00', '0.00'],
      ['4650', '40.50', '0.00'],
    ]);
  });

  it.each([
    ['299.99', '-0.01', PayrollDeductionStrategy],
    ['300.01', '0.01', ReimbursementStrategy],
  ])('balances a one cent difference: %s', (total, difference, strategy) => {
    const rows = build(difference, strategy, [['6240', total]], []);
    const cents = (column: 1 | 2) =>
      rows.reduce((sum, row) => sum + Math.round(Number(row[column]) * 100), 0);
    expect(cents(1)).toBe(cents(2));
    expect(rows).toHaveLength(3);
  });

  it('keeps one entry per expense and per refund', () => {
    const rows = build(
      '0',
      BalancedStrategy,
      [
        ['6240', '100'],
        ['6240', '100'],
      ],
      ['100'],
    );
    expect(rows.filter(([account]) => account === '6240')).toHaveLength(2);
    expect(rows.filter(([account]) => account === '5700')).toHaveLength(1);
  });

  it('refuses entries that do not balance', () => {
    expect(() => build('0', BalancedStrategy, [['6240', '250']], [])).toThrow(/Unbalanced/);
  });
});
