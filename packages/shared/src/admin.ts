import { z } from 'zod';
import { BudgetStatus, IdentityDocumentType, PersonStatus } from './enums';
import { decimalAmount } from './primitives';

export const userSchema = z.object({
  id: z.number().int(),
  email: z.string(),
  firstName: z.string().nullable(),
  lastName1: z.string().nullable(),
  lastName2: z.string().nullable(),
  documentType: z.number().int().nullable(),
  documentNumber: z.string().nullable(),
  departmentId: z.number().int().nullable(),
  departmentName: z.string().nullable(),
  isAdmin: z.boolean(),
  status: z.number().int(),
  managesDepartment: z.boolean(),
  hasAccess: z.boolean(),
});
export type User = z.infer<typeof userSchema>;
export const userListSchema = z.array(userSchema);

const optionalText = z.string().trim().max(100).nullable();

/** Fields an administrator can change on a person. Every field is optional. */
export const userUpdateSchema = z.object({
  departmentId: z.number().int().positive().nullable().optional(),
  isAdmin: z.boolean().optional(),
  status: z.number().int().min(PersonStatus.Active).max(PersonStatus.Inactive).optional(),
  firstName: optionalText.optional(),
  lastName1: optionalText.optional(),
  lastName2: optionalText.optional(),
  documentType: z
    .number()
    .int()
    .min(IdentityDocumentType.Dni)
    .max(IdentityDocumentType.Passport)
    .nullable()
    .optional(),
  documentNumber: optionalText.optional(),
});
export type UserUpdate = z.infer<typeof userUpdateSchema>;

export const departmentSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  managerId: z.number().int().nullable(),
  managerName: z.string().nullable(),
  memberCount: z.number().int(),
});
export type Department = z.infer<typeof departmentSchema>;
export const departmentListSchema = z.array(departmentSchema);

export const departmentCreateSchema = z.object({ name: z.string().trim().min(1).max(100) });
export const departmentUpdateSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  managerId: z.number().int().positive().nullable().optional(),
});
export type DepartmentUpdate = z.infer<typeof departmentUpdateSchema>;

export const budgetLineSchema = z.object({
  period: z.number().int(),
  departmentId: z.number().int(),
  departmentName: z.string(),
  breakdownId: z.number().int(),
  breakdownName: z.string(),
  lineId: z.number().int(),
  lineName: z.string(),
  allocated: z.string(),
  extension: z.string(),
  used: z.string(),
  available: z.string(),
  periodStatus: z.number().int(),
});
export type BudgetLineRow = z.infer<typeof budgetLineSchema>;
export const budgetListSchema = z.array(budgetLineSchema);

/** Query of the budget screen: both the year and the department are required. */
export const budgetQuerySchema = z.object({
  period: z.coerce.number().int().min(2000).max(2100),
  departmentId: z.coerce.number().int().positive(),
});
export type BudgetQuery = z.infer<typeof budgetQuerySchema>;

export const budgetLineUpsertSchema = z.object({
  period: z.number().int().min(2000).max(2100),
  departmentId: z.number().int().positive(),
  breakdownId: z.number().int().positive(),
  lineId: z.number().int().positive(),
  allocated: decimalAmount,
  extension: decimalAmount.default('0'),
});
export type BudgetLineUpsert = z.infer<typeof budgetLineUpsertSchema>;

export const budgetStatusSchema = z.object({
  period: z.number().int(),
  departmentId: z.number().int().positive(),
  breakdownId: z.number().int().positive(),
  status: z.number().int().min(BudgetStatus.Active).max(BudgetStatus.Closed),
});
