import { LineStatus } from '@provision/shared';
import { Prisma } from '../../generated/client';

interface TotalsLine {
  status: number;
  totalAmount: Prisma.Decimal;
  isRefund: boolean;
}

interface SettlementFigures {
  expenses: Prisma.Decimal;
  refunds: Prisma.Decimal;
  difference: Prisma.Decimal;
}

/**
 * Provisional closing figures (docs/dominio.md section 4). Only active documents count.
 * Business rule: `difference = expenses + refunds - requestAmount`.
 */
export function computeFigures(
  lines: readonly TotalsLine[],
  requestAmount: Prisma.Decimal,
): SettlementFigures {
  let expenses = new Prisma.Decimal(0);
  let refunds = new Prisma.Decimal(0);
  for (const line of lines) {
    if (line.status !== LineStatus.Active) continue;
    if (line.isRefund) refunds = refunds.plus(line.totalAmount);
    else expenses = expenses.plus(line.totalAmount);
  }
  return { expenses, refunds, difference: expenses.plus(refunds).minus(requestAmount) };
}

/** `computeFigures` over documents as they are read from the database. */
export function figuresOfLines(
  lines: readonly {
    status: number;
    totalAmount: Prisma.Decimal;
    documentType: { isRefund: boolean };
  }[],
  requestAmount: Prisma.Decimal,
): SettlementFigures {
  return computeFigures(
    lines.map((line) => ({
      status: line.status,
      totalAmount: line.totalAmount,
      isRefund: line.documentType.isRefund,
    })),
    requestAmount,
  );
}
