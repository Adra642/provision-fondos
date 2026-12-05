/** Funds request status codes (docs/dominio.md section 2). */
export const RequestStatus = {
  Editing: 0,
  Approved: 1,
  Delivered: 2,
  Observed: 3,
  Rejected: 4,
  Authorized: 5,
  Cancelled: 6,
} as const;
export type RequestStatus = (typeof RequestStatus)[keyof typeof RequestStatus];

/** Settlement status codes (docs/dominio.md section 3). */
export const SettlementStatus = {
  Editing: 0,
  Approved: 1,
  Authorized: 2,
  Observed: 3,
  Rejected: 4,
  PendingApproval: 5,
  SentToControl: 6,
} as const;
export type SettlementStatus = (typeof SettlementStatus)[keyof typeof SettlementStatus];

/** Settlement document status: rejected documents never return to active. */
export const LineStatus = { Active: 0, Rejected: 1 } as const;
export type LineStatus = (typeof LineStatus)[keyof typeof LineStatus];

/** Person status flag. */
export const PersonStatus = { Active: 0, Inactive: 1 } as const;
export type PersonStatus = (typeof PersonStatus)[keyof typeof PersonStatus];

/** Department budget period status. */
export const BudgetStatus = { Active: 0, Closed: 1 } as const;
export type BudgetStatus = (typeof BudgetStatus)[keyof typeof BudgetStatus];

/** Identity document type of a person. */
export const IdentityDocumentType = { Dni: 1, Nie: 2, Passport: 3 } as const;
export type IdentityDocumentType = (typeof IdentityDocumentType)[keyof typeof IdentityDocumentType];

/** Who made the last observation on a settlement. */
export const ObservationOrigin = { Area: 'AREA', Control: 'CONTROL' } as const;
export type ObservationOrigin = (typeof ObservationOrigin)[keyof typeof ObservationOrigin];

/** Entity an observation or status history row belongs to. */
export const EntityType = { Request: 'REQUEST', Settlement: 'SETTLEMENT' } as const;
export type EntityType = (typeof EntityType)[keyof typeof EntityType];

/** Result of closing a settlement with a non-zero difference. */
export const AdjustmentType = {
  Reimbursement: 'REEMBOLSO',
  PayrollDeduction: 'DESCUENTO',
} as const;
export type AdjustmentType = (typeof AdjustmentType)[keyof typeof AdjustmentType];

/** Keys of the `parametro` table. */
export const ParameterKey = {
  MaxSpendDays: 'max_dias_gasto',
  ExtraSettlementDays: 'dias_extra_liquidacion',
  DifferenceLimit: 'limite_diferencia',
  AdvanceAccount: 'cuenta_anticipo',
  PersonnelAccount: 'cuenta_personal',
  TreasuryAccount: 'cuenta_tesoreria',
} as const;
export type ParameterKey = (typeof ParameterKey)[keyof typeof ParameterKey];

/** Default values the seed stores for each parameter. */
export const DEFAULT_PARAMETERS: Readonly<Record<ParameterKey, string>> = {
  [ParameterKey.MaxSpendDays]: '30',
  [ParameterKey.ExtraSettlementDays]: '10',
  [ParameterKey.DifferenceLimit]: '100',
  [ParameterKey.AdvanceAccount]: '4070',
  [ParameterKey.PersonnelAccount]: '4650',
  [ParameterKey.TreasuryAccount]: '5700',
};
