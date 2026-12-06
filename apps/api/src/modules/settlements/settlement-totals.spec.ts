import { LineStatus } from '@provision/shared';
import { describe, expect, it } from 'vitest';
import { Prisma } from '../../generated/client';
import { computeFigures } from './settlement-totals';

const D = (value: string) => new Prisma.Decimal(value);
const line = (amount: string, isRefund = false, status: number = LineStatus.Active) => ({
  status,
  totalAmount: D(amount),
  isRefund,
});

describe('computeFigures', () => {
  it('adds expenses and refunds apart and subtracts the request amount', () => {
    const figures = computeFigures([line('120.50'), line('30'), line('49.50', true)], D('200'));
    expect(figures.expenses.toFixed(2)).toBe('150.50');
    expect(figures.refunds.toFixed(2)).toBe('49.50');
    expect(figures.difference.toFixed(2)).toBe('0.00');
  });

  it('ignores rejected documents', () => {
    const figures = computeFigures(
      [line('100'), line('500', false, LineStatus.Rejected)],
      D('100'),
    );
    expect(figures.expenses.toFixed(2)).toBe('100.00');
    expect(figures.difference.toFixed(2)).toBe('0.00');
  });

  it('is negative when less was spent than requested and exact in cents', () => {
    expect(computeFigures([line('0.10'), line('0.20')], D('0.30')).difference.toFixed(2)).toBe(
      '0.00',
    );
    expect(computeFigures([], D('300')).difference.toFixed(2)).toBe('-300.00');
  });
});
