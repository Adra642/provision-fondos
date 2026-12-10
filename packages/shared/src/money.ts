import { decimalAmount } from './primitives';

/**
 * Decimal money amount transported as a string with at most two decimals (never a float).
 * Business rule: amounts are positive and use `Decimal(12,2)` in the database.
 */
export const moneyStringSchema = decimalAmount.refine(
  // Any non-zero digit means positive: money is never read as a float.
  (value) => /[1-9]/.test(value),
  'El importe debe ser positivo',
);
