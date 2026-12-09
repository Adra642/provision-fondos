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
  /** Number printed on the document (invoice, receipt or payment slip). */
  documentNumber: z.string().trim().min(1).max(30),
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
  Authorize: 'authorize',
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
  SettlementAction.Authorize,
]);

export const settlementSummarySchema = z.object({
  id: z.number().int(),
  requestId: z.number().int(),
  requestTitle: z.string(),
  /** Amount of the funds request being settled. */
  requestAmount: z.string(),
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
  documentNumber: z.string(),
  documentDate: z.string(),
  /** Dated before delivery or after the maximum spend date. Informational only. */
  outsideWindow: z.boolean(),
  totalAmount: z.string(),
  vatAmount: z.string(),
  /** 0 active, 1 rejected by Control de Gestión. */
  status: z.number().int(),
  /** Budget line assigned by Control de Gestión when it authorized. */
  budget: z
    .object({ breakdownId: z.number().int(), lineId: z.number().int(), label: z.string() })
    .nullable(),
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

/** How the settlement would close, or did close, with the figures shown to Control. */
export const ClosingResult = {
  Balanced: 'BALANCED',
  Deduction: 'DEDUCTION',
  Reimbursement: 'REIMBURSEMENT',
  OutOfLimit: 'OUT_OF_LIMIT',
} as const;
export type ClosingResult = (typeof ClosingResult)[keyof typeof ClosingResult];

export const settlementClosingSchema = z.object({
  result: z.enum(['BALANCED', 'DEDUCTION', 'REIMBURSEMENT', 'OUT_OF_LIMIT']),
  /** Absolute value of the reimbursement or deduction; zero when balanced. */
  amount: z.string(),
  limit: z.string(),
});
export type SettlementClosing = z.infer<typeof settlementClosingSchema>;

export const accountingEntrySchema = z.object({
  account: z.string(),
  debit: z.string(),
  credit: z.string(),
});
export type AccountingEntryView = z.infer<typeof accountingEntrySchema>;

/** Budget line Control can choose for an expense document, with its free balance. */
export const assignmentLineSchema = z.object({
  breakdownId: z.number().int(),
  lineId: z.number().int(),
  label: z.string(),
  available: z.string(),
});
export type AssignmentLine = z.infer<typeof assignmentLineSchema>;

/**
 * Body of the authorize action. Documents not listed use the line chosen in the request
 * (decision 0001). Refunds and rejected documents never take a budget line.
 */
export const settlementAuthorizeInputSchema = z.object({
  assignments: z
    .array(
      z.object({
        lineNumber: z.number().int().positive(),
        breakdownId: z.number().int().positive(),
        lineId: z.number().int().positive(),
      }),
    )
    .max(200)
    .default([]),
});
export type SettlementAuthorizeInput = z.infer<typeof settlementAuthorizeInputSchema>;

export const settlementDetailSchema = settlementSummarySchema.extend({
  maxSpendDate: z.string().nullable(),
  maxSettlementDate: z.string().nullable(),
  canEditLines: z.boolean(),
  lines: z.array(settlementLineSchema),
  totals: settlementTotalsSchema,
  closing: settlementClosingSchema,
  /** Entries generated on authorization; empty before. */
  entries: z.array(accountingEntrySchema),
  /** Lines Control can assign; filled only for the person who may authorize. */
  assignmentLines: z.array(assignmentLineSchema),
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
