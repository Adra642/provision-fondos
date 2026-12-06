import { describe, expect, it } from 'vitest';
import { Prisma } from '../../generated/client';
import { BudgetAvailabilityPolicy } from './budget-availability.policy';

const policy = new BudgetAvailabilityPolicy();
const D = (value: string) => new Prisma.Decimal(value);
const line = (allocated: string, extension = '0', used = '0') => ({
  allocated: D(allocated),
  extension: D(extension),
  used: D(used),
});

describe('BudgetAvailabilityPolicy', () => {
  it('authorizes when the balance equals the amount exactly', () => {
    expect(policy.check(D('1000'), [line('1000')]).sufficient).toBe(true);
  });

  it('refuses when the balance is one cent short', () => {
    const result = policy.check(D('1000'), [line('999.99')]);
    expect(result.sufficient).toBe(false);
    expect(result.available.toFixed(2)).toBe('999.99');
  });

  it('adds extensions and subtracts what was used across all lines', () => {
    const result = policy.check(D('900'), [line('500', '100', '200'), line('300', '0', '0')]);
    expect(result.available.toFixed(2)).toBe('700.00');
    expect(result.sufficient).toBe(false);
  });

  it('counts the lines of the whole department, not only one', () => {
    expect(policy.check(D('1500'), [line('1000'), line('600')]).sufficient).toBe(true);
  });

  it('refuses when there are no budget lines', () => {
    expect(policy.check(D('1'), []).sufficient).toBe(false);
  });
});
