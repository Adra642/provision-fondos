import { z } from 'zod';

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha con formato AAAA-MM-DD');

/** Optional date range of the reports. Requests use their date; settlements their opening date. */
export const reportFilterSchema = z
  .object({ from: dateString.optional(), to: dateString.optional() })
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    message: 'La fecha inicial no puede ser posterior a la final',
  });
export type ReportFilter = z.infer<typeof reportFilterSchema>;

const count = z.number().int();
const amount = z.string();

export const statusTotalSchema = z.object({ status: z.number().int(), count, amount });
export const departmentTotalSchema = z.object({
  departmentId: z.number().int().nullable(),
  name: z.string(),
  count,
  amount,
});
export const lineTotalSchema = z.object({
  breakdownId: z.number().int(),
  lineId: z.number().int(),
  label: z.string(),
  count,
  amount,
});

export const requestsReportSchema = z.object({
  total: z.object({ count, amount }),
  byStatus: z.array(statusTotalSchema),
  byDepartment: z.array(departmentTotalSchema),
  byLine: z.array(lineTotalSchema),
});
export type RequestsReport = z.infer<typeof requestsReportSchema>;

const adjustmentTotalSchema = z.object({ count, amount });

/**
 * Settlement figures count the active documents: `amount` is the expenses (refunds
 * excluded). By line only authorized settlements count, because only they have a budget line.
 */
export const settlementsReportSchema = z.object({
  total: z.object({ count, amount }),
  byStatus: z.array(statusTotalSchema),
  byDepartment: z.array(departmentTotalSchema),
  byLine: z.array(lineTotalSchema),
  reimbursements: adjustmentTotalSchema,
  deductions: adjustmentTotalSchema,
});
export type SettlementsReport = z.infer<typeof settlementsReportSchema>;

/** Cards of the dashboard (decision 0016). */
export const dashboardSchema = z.object({
  executed: z.object({ settlements: count, amount }),
  inProgress: z.object({ requests: count, settlements: count, amount }),
  observed: z.object({ requests: count, settlements: count }),
  cancelled: z.object({ requests: count }),
  rejected: z.object({ requests: count, settlements: count }),
  reimbursements: adjustmentTotalSchema,
  deductions: adjustmentTotalSchema,
});
export type Dashboard = z.infer<typeof dashboardSchema>;
