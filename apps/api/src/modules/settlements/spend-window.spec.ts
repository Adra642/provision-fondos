import { describe, expect, it } from 'vitest';
import { isOutsideSpendWindow } from './spend-window';

const d = (value: string) => new Date(`${value}T00:00:00.000Z`);
const delivery = d('2026-12-07');
const maxSpend = d('2026-12-12');

describe('isOutsideSpendWindow', () => {
  it('accepts the first and the last day of the window', () => {
    expect(isOutsideSpendWindow(d('2026-12-07'), delivery, maxSpend)).toBe(false);
    expect(isOutsideSpendWindow(d('2026-12-12'), delivery, maxSpend)).toBe(false);
    expect(isOutsideSpendWindow(d('2026-12-09'), delivery, maxSpend)).toBe(false);
  });

  it('marks the day before delivery and the day after the maximum spend date', () => {
    expect(isOutsideSpendWindow(d('2026-12-06'), delivery, maxSpend)).toBe(true);
    expect(isOutsideSpendWindow(d('2026-12-13'), delivery, maxSpend)).toBe(true);
  });

  it('has no window when the request has no delivery dates', () => {
    expect(isOutsideSpendWindow(d('2020-01-01'), null, null)).toBe(false);
    expect(isOutsideSpendWindow(d('2020-01-01'), delivery, null)).toBe(false);
  });
});
