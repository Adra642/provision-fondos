import { z } from 'zod';
import { ParameterKey } from './enums';

export const documentTypeSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  hasVat: z.boolean(),
  isRefund: z.boolean(),
  /** Some settlement document already uses it, so only its name can change. */
  inUse: z.boolean(),
});
export type DocumentTypeView = z.infer<typeof documentTypeSchema>;
export const documentTypeListSchema = z.array(documentTypeSchema);

const typeName = z.string().trim().min(1).max(100);

export const documentTypeInputSchema = z.object({
  name: typeName,
  hasVat: z.boolean(),
  isRefund: z.boolean(),
});
export type DocumentTypeInput = z.infer<typeof documentTypeInputSchema>;
export const documentTypeUpdateSchema = documentTypeInputSchema.partial();
export type DocumentTypeUpdate = z.infer<typeof documentTypeUpdateSchema>;

export const expenseTypeSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  accountCode: z.string(),
  defaultDescription: z.string().nullable(),
  active: z.boolean(),
});
export type ExpenseTypeView = z.infer<typeof expenseTypeSchema>;
export const expenseTypeListSchema = z.array(expenseTypeSchema);

const ACCOUNT_PATTERN = /^\d{3,10}$/;
const accountCode = z.string().trim().regex(ACCOUNT_PATTERN, 'Cuenta contable de 3 a 10 dígitos');

export const expenseTypeInputSchema = z.object({
  name: typeName,
  accountCode,
  defaultDescription: z.string().trim().max(500).nullish(),
});
export type ExpenseTypeInput = z.infer<typeof expenseTypeInputSchema>;
export const expenseTypeUpdateSchema = expenseTypeInputSchema
  .partial()
  .extend({ active: z.boolean().optional() });
export type ExpenseTypeUpdate = z.infer<typeof expenseTypeUpdateSchema>;

/** Allowed values of each system parameter. */
export const PARAMETER_VALUE_RULES: Readonly<
  Record<ParameterKey, { pattern: RegExp; help: string }>
> = {
  [ParameterKey.MaxSpendDays]: { pattern: /^[1-9]\d{0,3}$/, help: 'Entero positivo' },
  [ParameterKey.ExtraSettlementDays]: { pattern: /^\d{1,4}$/, help: 'Entero de 0 en adelante' },
  [ParameterKey.DifferenceLimit]: {
    pattern: /^\d{1,8}(\.\d{1,2})?$/,
    help: 'Importe de 0 en adelante con hasta 2 decimales',
  },
  [ParameterKey.AdvanceAccount]: { pattern: ACCOUNT_PATTERN, help: 'Cuenta de 3 a 10 dígitos' },
  [ParameterKey.PersonnelAccount]: { pattern: ACCOUNT_PATTERN, help: 'Cuenta de 3 a 10 dígitos' },
  [ParameterKey.TreasuryAccount]: { pattern: ACCOUNT_PATTERN, help: 'Cuenta de 3 a 10 dígitos' },
};

/** True when the value is acceptable for the parameter. */
export function isValidParameterValue(key: ParameterKey, value: string): boolean {
  return PARAMETER_VALUE_RULES[key].pattern.test(value);
}

export const parameterSchema = z.object({ key: z.string(), value: z.string() });
export type ParameterView = z.infer<typeof parameterSchema>;
export const parameterListSchema = z.array(parameterSchema);
export const parameterUpdateSchema = z.object({ value: z.string().trim().min(1).max(50) });
export type ParameterUpdate = z.infer<typeof parameterUpdateSchema>;
