import { z } from 'zod';

/**
 * Decimal money amount transported as a string with at most two decimals (never a float).
 * Business rule: amounts are positive and use `Decimal(12,2)` in the database.
 */
export const moneyStringSchema = z
  .string()
  .regex(/^\d{1,10}(\.\d{1,2})?$/, 'Importe con hasta 2 decimales')
  .refine((value) => Number(value) > 0, 'El importe debe ser positivo');

export type MoneyString = z.infer<typeof moneyStringSchema>;
