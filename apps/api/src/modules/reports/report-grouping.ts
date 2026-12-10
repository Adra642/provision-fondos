import { Prisma } from '../../generated/client';

const ZERO = new Prisma.Decimal(0);
const NO_DEPARTMENT = 'Sin departamento';

export const fixed = (value: Prisma.Decimal): string => value.toFixed(2);

export const sum = (values: Prisma.Decimal[]): Prisma.Decimal =>
  values.reduce((total, value) => total.plus(value), ZERO);

interface Bucket {
  count: number;
  amount: Prisma.Decimal;
}

/** Adds an amount to the bucket of a key, creating it with its labels on first use. */
function add<K, L>(map: Map<K, Bucket & L>, key: K, labels: L, amount: Prisma.Decimal): void {
  const bucket = map.get(key) ?? { ...labels, count: 0, amount: ZERO };
  map.set(key, { ...bucket, count: bucket.count + 1, amount: bucket.amount.plus(amount) });
}

/** The amounts of a report grouped by status, department and budget line. */
export class ReportGrouping {
  private count = 0;
  private amount = ZERO;
  private readonly byStatus = new Map<number, Bucket & { status: number }>();
  private readonly byDepartment = new Map<string, Bucket & { departmentId: number | null }>();
  private readonly byLine = new Map<
    string,
    Bucket & { breakdownId: number; lineId: number; label: string }
  >();

  /** Counts a record in the total and under its status. */
  addRecord(status: number, amount: Prisma.Decimal): void {
    this.count += 1;
    this.amount = this.amount.plus(amount);
    add(this.byStatus, status, { status }, amount);
  }

  addDepartment(department: { id: number; name: string } | null, amount: Prisma.Decimal): void {
    const name = department?.name ?? NO_DEPARTMENT;
    add(this.byDepartment, name, { departmentId: department?.id ?? null }, amount);
  }

  addLine(breakdownId: number, lineId: number, label: string, amount: Prisma.Decimal): void {
    add(this.byLine, `${breakdownId}:${lineId}`, { breakdownId, lineId, label }, amount);
  }

  /** The groups as the reports answer them: ordered and with amounts as text. */
  result() {
    return {
      total: { count: this.count, amount: fixed(this.amount) },
      byStatus: [...this.byStatus.values()]
        .sort((a, b) => a.status - b.status)
        .map((group) => ({ ...group, amount: fixed(group.amount) })),
      byDepartment: [...this.byDepartment]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, group]) => ({ ...group, name, amount: fixed(group.amount) })),
      byLine: [...this.byLine.values()]
        .sort((a, b) => a.breakdownId - b.breakdownId || a.lineId - b.lineId)
        .map((group) => ({ ...group, amount: fixed(group.amount) })),
    };
  }
}
