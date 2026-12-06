import { z } from 'zod';

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha con formato AAAA-MM-DD');

/** Whole positive amount in euros, as a string (money never travels as a float). */
export const wholeAmountSchema = z.string().regex(/^[1-9]\d{0,9}$/, 'Importe entero positivo');

/** Body to create or edit a funds request. */
export const requestInputSchema = z.object({
  title: z.string().trim().min(1).max(150),
  description: z.string().trim().min(1).max(2000),
  amount: wholeAmountSchema,
  breakdownId: z.number().int().positive(),
  lineId: z.number().int().positive(),
  neededDate: dateString,
  spendDays: z.number().int().positive(),
  /** Answer to the last observation; used when the requester edits an observed request. */
  reply: z.string().trim().max(2000).optional(),
});
export type RequestInput = z.infer<typeof requestInputSchema>;

/** Body of the observe action: the observation is mandatory. */
export const observationInputSchema = z.object({ text: z.string().trim().min(1).max(2000) });
export type ObservationInput = z.infer<typeof observationInputSchema>;

/** Actions a person can take on a request. */
export const RequestAction = {
  Edit: 'edit',
  Approve: 'approve',
  Observe: 'observe',
  Reject: 'reject',
  Cancel: 'cancel',
  Authorize: 'authorize',
  Deliver: 'deliver',
} as const;
export type RequestAction = (typeof RequestAction)[keyof typeof RequestAction];
export const requestActionSchema = z.enum([
  RequestAction.Edit,
  RequestAction.Approve,
  RequestAction.Observe,
  RequestAction.Reject,
  RequestAction.Cancel,
  RequestAction.Authorize,
  RequestAction.Deliver,
]);

export const requestSummarySchema = z.object({
  id: z.number().int(),
  title: z.string(),
  status: z.number().int(),
  amount: z.string(),
  requestDate: z.string(),
  requester: z.object({ id: z.number().int(), name: z.string() }),
  department: z.object({ id: z.number().int(), name: z.string() }).nullable(),
  allowedActions: z.array(requestActionSchema),
});
export type RequestSummary = z.infer<typeof requestSummarySchema>;

export const requestListSchema = z.array(requestSummarySchema);

export const requestDetailSchema = requestSummarySchema.extend({
  description: z.string(),
  breakdownId: z.number().int(),
  lineId: z.number().int(),
  lineName: z.string(),
  neededDate: z.string(),
  spendDays: z.number().int(),
  deliveryDate: z.string().nullable(),
  maxSpendDate: z.string().nullable(),
  maxSettlementDate: z.string().nullable(),
  settlementId: z.number().int().nullable(),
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
    z.object({
      id: z.number().int(),
      author: z.string(),
      text: z.string(),
      reply: z.string().nullable(),
      at: z.string(),
    }),
  ),
});
export type RequestDetail = z.infer<typeof requestDetailSchema>;

/** Lines the signed-in person can choose when creating a request. */
export const requestOptionsSchema = z.object({
  maxSpendDays: z.number().int(),
  lines: z.array(
    z.object({ breakdownId: z.number().int(), lineId: z.number().int(), label: z.string() }),
  ),
});
export type RequestOptions = z.infer<typeof requestOptionsSchema>;
