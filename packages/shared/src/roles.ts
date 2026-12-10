import { z } from 'zod';

/** Domain roles (docs/dominio.md section 1). A person can hold several. */
export const Role = {
  General: 'GENERAL',
  AreaManager: 'AREA_MANAGER',
  Control: 'CONTROL',
  Treasury: 'TREASURY',
  Admin: 'ADMIN',
  Pending: 'PENDING',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

/** Names of the departments whose managers get transversal roles. */
export const ControlDepartmentName = 'CONTROL DE GESTION';
export const TreasuryDepartmentName = 'TESORERIA';

export const roleSchema = z.enum([
  Role.General,
  Role.AreaManager,
  Role.Control,
  Role.Treasury,
  Role.Admin,
  Role.Pending,
]);

/** Response of GET /me. */
export const meResponseSchema = z.object({
  id: z.number().int(),
  email: z.string(),
  fullName: z.string().nullable(),
  active: z.boolean(),
  department: z.object({ id: z.number().int(), name: z.string() }).nullable(),
  roles: z.array(roleSchema),
  /** False when settlements can never concern the person. Defaults to true for older APIs. */
  hasSettlements: z.boolean().default(true),
});
export type MeResponse = z.infer<typeof meResponseSchema>;

/** Uniform error body returned by the API. */
export const apiErrorSchema = z.object({
  statusCode: z.number().int(),
  error: z.string(),
  message: z.string(),
  details: z.unknown().optional(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
