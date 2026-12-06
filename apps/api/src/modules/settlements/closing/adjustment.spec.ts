import { describe, expect, it } from 'vitest';
import { Prisma } from '../../../generated/client';
import {
  BalancedStrategy,
  PayrollDeductionStrategy,
  ReimbursementStrategy,
  selectAdjustment,
} from './adjustment';

const D = (value: string) => new Prisma.Decimal(value);
const LIMIT = D('100');

describe('selectAdjustment', () => {
  it.each([
    ['-100', PayrollDeductionStrategy],
    ['-100.01', null],
    ['-0.01', PayrollDeductionStrategy],
    ['0', BalancedStrategy],
    ['0.00', BalancedStrategy],
    ['0.01', ReimbursementStrategy],
    ['100', ReimbursementStrategy],
    ['100.01', null],
  ])('difference %s selects %s', (difference, expected) => {
    expect(selectAdjustment(D(difference), LIMIT)).toBe(expected);
  });

  it('follows a different limit', () => {
    expect(selectAdjustment(D('50'), D('50'))).toBe(ReimbursementStrategy);
    expect(selectAdjustment(D('50.01'), D('50'))).toBeNull();
  });

  it('computes the absolute amount and the personnel entry of each strategy', () => {
    expect(PayrollDeductionStrategy.amount(D('-40.5')).toFixed(2)).toBe('40.50');
    expect(ReimbursementStrategy.amount(D('40.5')).toFixed(2)).toBe('40.50');
    expect(BalancedStrategy.amount(D('0')).toFixed(2)).toBe('0.00');
    const deduction = PayrollDeductionStrategy.personnelEntry(D('-40.5'), '4650');
    expect([deduction?.debit.toFixed(2), deduction?.credit.toFixed(2)]).toEqual(['40.50', '0.00']);
    const refund = ReimbursementStrategy.personnelEntry(D('40.5'), '4650');
    expect([refund?.debit.toFixed(2), refund?.credit.toFixed(2)]).toEqual(['0.00', '40.50']);
    expect(BalancedStrategy.personnelEntry(D('0'), '4650')).toBeNull();
  });
});
