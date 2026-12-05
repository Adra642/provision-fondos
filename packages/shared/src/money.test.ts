import { describe, expect, it } from 'vitest';
import { moneyStringSchema } from './money';

describe('moneyStringSchema', () => {
  it('accepts positive amounts with up to two decimals', () => {
    expect(moneyStringSchema.safeParse('100').success).toBe(true);
    expect(moneyStringSchema.safeParse('100.25').success).toBe(true);
  });

  it('rejects zero, negatives and more than two decimals', () => {
    expect(moneyStringSchema.safeParse('0').success).toBe(false);
    expect(moneyStringSchema.safeParse('-1').success).toBe(false);
    expect(moneyStringSchema.safeParse('1.001').success).toBe(false);
  });
});
