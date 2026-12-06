import { z } from 'zod';
import { moneyStringSchema } from './money';

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha con formato AAAA-MM-DD');

/** VAT amount: zero or positive with at most two decimals (the total must be positive). */
export const vatStringSchema = z
  .string()
  .regex(/^\d{1,10}(\.\d{1,2})?$/, 'IVA con hasta 2 decimales');

/**
 * Body to add a document to a settlement. Rules that need the catalogs (VAT allowed,
 * expense type required unless it is a refund) are checked by the API.
 */
export const settlementLineInputSchema = z.object({
  documentTypeId: z.number().int().positive(),
  documentDate: dateString,
  totalAmount: moneyStringSchema,
  vatAmount: vatStringSchema.default('0'),
  expenseTypeId: z.number().int().positive().nullish(),
  /** Defaults to the description of the expense type when left empty. */
  description: z.string().trim().max(500).nullish(),
});
export type SettlementLineInput = z.infer<typeof settlementLineInputSchema>;

/** Actions a person can take on a settlement. `observe` and `reject` depend on the status. */
export const SettlementAction = {
  Edit: 'edit',
  Submit: 'submit',
  Approve: 'approve',
  Observe: 'observe',
  Reject: 'reject',
  Revert: 'revert',
  Send: 'send',
  Return: 'return',
} as const;
export type SettlementAction = (typeof SettlementAction)[keyof typeof SettlementAction];
export const settlementActionSchema = z.enum([
  SettlementAction.Edit,
  SettlementAction.Submit,
  SettlementAction.Approve,
  SettlementAction.Observe,
  SettlementAction.Reject,
  SettlementAction.Revert,
  SettlementAction.Send,
  SettlementAction.Return,
]);

export const settlementSummarySchema = z.object({
  id: z.number().int(),
  requestId: z.number().int(),
  requestTitle: z.string(),
  status: z.number().int(),
  observationOrigin: z.enum(['AREA', 'CONTROL']).nullable(),
  requester: z.object({ id: z.number().int(), name: z.string() }),
  department: z.object({ id: z.number().int(), name: z.string() }).nullable(),
  date: z.string(),
  /** Past the settlement deadline while still with the requester. Informational only. */
  overdue: z.boolean(),
  allowedActions: z.array(settlementActionSchema),
});
export type SettlementSummary = z.infer<typeof settlementSummarySchema>;

export const settlementListSchema = z.array(settlementSummarySchema);

export const settlementLineSchema = z.object({
  lineNumber: z.number().int(),
  documentTypeId: z.number().int(),
  documentTypeName: z.string(),
  isRefund: z.boolean(),
  documentDate: z.string(),
  /** Dated before delivery or after the maximum spend date. Informational only. */
  outsideWindow: z.boolean(),
  totalAmount: z.string(),
  vatAmount: z.string(),
  /** 0 active, 1 rejected by Control de Gestión. */
  status: z.number().int(),
  expenseTypeId: z.number().int().nullable(),
  expenseTypeName: z.string().nullable(),
  description: z.string().nullable(),
  hasReceipt: z.boolean(),
});
export type SettlementLineView = z.infer<typeof settlementLineSchema>;

/** Provisional figures over the active documents (docs/dominio.md section 4). */
export const settlementTotalsSchema = z.object({
  expenses: z.string(),
  refunds: z.string(),
  requestAmount: z.string(),
  difference: z.string(),
});
export type SettlementTotals = z.infer<typeof settlementTotalsSchema>;

export const settlementDetailSchema = settlementSummarySchema.extend({
  requestAmount: z.string(),
  maxSpendDate: z.string().nullable(),
  maxSettlementDate: z.string().nullable(),
  canEditLines: z.boolean(),
  lines: z.array(settlementLineSchema),
  totals: settlementTotalsSchema,
  history: z.array(
    z.object({
      id: z.number().int(),
      fromStatus: z.number().int().nullable(),
      toStatus: z.number().int(),
      actor: z.string(),
      at: z.string(),
    }),
  ),
  observations: z.array(
    z.object({ id: z.number().int(), author: z.string(), text: z.string(), at: z.string() }),
  ),
});
export type SettlementDetail = z.infer<typeof settlementDetailSchema>;

/** Catalogs needed by the document form. */
export const settlementOptionsSchema = z.object({
  documentTypes: z.array(
    z.object({
      id: z.number().int(),
      name: z.string(),
      hasVat: z.boolean(),
      isRefund: z.boolean(),
    }),
  ),
  expenseTypes: z.array(
    z.object({
      id: z.number().int(),
      name: z.string(),
      defaultDescription: z.string().nullable(),
    }),
  ),
});
export type SettlementOptions = z.infer<typeof settlementOptionsSchema>;

/** Short-lived link to download a receipt. */
export const receiptLinkSchema = z.object({ url: z.string().url() });
export type ReceiptLink = z.infer<typeof receiptLinkSchema>;

/** Receipt limits shared by the form and the API. */
export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;
export const RECEIPT_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'] as const;
