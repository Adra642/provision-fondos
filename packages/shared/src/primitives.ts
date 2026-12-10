import { z } from 'zod';

/** Calendar date as `YYYY-MM-DD`. */
export const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha con formato AAAA-MM-DD');

/** Pattern of a decimal money amount with at most two decimals (`Decimal(12,2)`). */
export const DECIMAL_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;

/** Decimal amount, zero allowed, transported as a string. */
export const decimalAmount = z.string().regex(DECIMAL_PATTERN, 'Importe con hasta 2 decimales');

/** A record shown by its name. */
export const idName = z.object({ id: z.number().int(), name: z.string() });

/** One status change of a request or settlement. */
export const historyEntrySchema = z.object({
  id: z.number().int(),
  fromStatus: z.number().int().nullable(),
  toStatus: z.number().int(),
  actor: z.string(),
  at: z.string(),
});

/** One observation made on a request or settlement. */
export const observationEntrySchema = z.object({
  id: z.number().int(),
  author: z.string(),
  text: z.string(),
  at: z.string(),
});
