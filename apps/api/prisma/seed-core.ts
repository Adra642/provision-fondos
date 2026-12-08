import { DEFAULT_PARAMETERS, IdentityDocumentType, PersonStatus } from '@provision/shared';
import type { PrismaClient } from '../src/generated/client';

/** Seeded person definition: the manager of a department or a plain user. */
export interface SeedPerson {
  email: string;
  firstName: string;
  lastName1: string;
  lastName2: string;
  documentNumber: string;
  department: string;
  isAdmin: boolean;
}

export const SEED_PEOPLE: readonly SeedPerson[] = [
  {
    email: 'tesoreria@fondos.test',
    firstName: 'Javier',
    lastName1: 'Morales',
    lastName2: 'Castillo',
    documentNumber: '10000001A',
    department: 'TESORERIA',
    isAdmin: false,
  },
  {
    email: 'control@fondos.test',
    firstName: 'Laura',
    lastName1: 'Sánchez',
    lastName2: 'Romero',
    documentNumber: '10000002B',
    department: 'CONTROL DE GESTION',
    isAdmin: false,
  },
  {
    email: 'comercial@fondos.test',
    firstName: 'Andrés',
    lastName1: 'Ortega',
    lastName2: 'Molina',
    documentNumber: '10000003C',
    department: 'COMERCIAL',
    isAdmin: false,
  },
  {
    email: 'usuario@fondos.test',
    firstName: 'Lucía',
    lastName1: 'Fernández',
    lastName2: 'Gil',
    documentNumber: '10000004D',
    department: 'COMERCIAL',
    isAdmin: false,
  },
  {
    email: 'usuario2@fondos.test',
    firstName: 'Diego',
    lastName1: 'Herrera',
    lastName2: 'Prieto',
    documentNumber: '10000006F',
    department: 'COMERCIAL',
    isAdmin: false,
  },
  {
    email: 'admin@fondos.test',
    firstName: 'Elena',
    lastName1: 'Vidal',
    lastName2: 'Serrano',
    documentNumber: '10000005E',
    department: 'CONTROL DE GESTION',
    isAdmin: true,
  },
];

/** Managers by department; every manager belongs to the department they lead. */
export const SEED_MANAGERS: Readonly<Record<string, string>> = {
  TESORERIA: 'tesoreria@fondos.test',
  'CONTROL DE GESTION': 'control@fondos.test',
  COMERCIAL: 'comercial@fondos.test',
};

const DOCUMENT_TYPES = [
  { id: 1, name: 'Factura', hasVat: true, isRefund: false },
  { id: 2, name: 'Boleta', hasVat: false, isRefund: false },
  { id: 3, name: 'Ingreso de dinero', hasVat: false, isRefund: true },
];

const EXPENSE_TYPES = [
  {
    name: 'Transporte',
    accountCode: '6240',
    defaultDescription: 'Desplazamiento por motivos de trabajo',
  },
  {
    name: 'Alojamiento',
    accountCode: '6290',
    defaultDescription: 'Alojamiento durante el desplazamiento',
  },
  {
    name: 'Dietas y manutención',
    accountCode: '6291',
    defaultDescription: 'Comidas durante el desplazamiento',
  },
  { name: 'Atenciones a clientes', accountCode: '6270', defaultDescription: null },
  { name: 'Material de oficina', accountCode: '6020', defaultDescription: null },
];

const BREAKDOWNS = [
  { id: 1, name: 'Gastos de viaje', lines: ['Transporte', 'Alojamiento', 'Dietas'] },
  { id: 2, name: 'Gastos de representación', lines: ['Atenciones a clientes'] },
  { id: 3, name: 'Suministros', lines: ['Material de oficina'] },
];

const SEED_ALLOCATION = '5000.00';

/** Current year in Europe/Madrid, the one whose budget the scripts load. */
export function currentSeedPeriod(): number {
  const format = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Europe/Madrid' });
  return Number(format.format(new Date()));
}

/** Year used for the seeded budget; the caller supplies it so tests are deterministic. */
export interface SeedOptions {
  period: number;
}

/**
 * Loads reference data, departments, people, catalogs, parameters and the budget.
 * Idempotent: running it twice leaves the same rows. Departments start without a
 * manager and receive it once the manager exists, as the specification requires.
 */
export async function seedDatabase(prisma: PrismaClient, options: SeedOptions): Promise<void> {
  await seedDepartments(prisma);
  await seedPeople(prisma);
  await assignManagers(prisma);
  await seedCatalogs(prisma);
  await seedParameters(prisma);
  await seedBudget(prisma, options.period);
}

async function seedDepartments(prisma: PrismaClient): Promise<void> {
  for (const name of Object.keys(SEED_MANAGERS)) {
    await prisma.department.upsert({ where: { name }, update: {}, create: { name } });
  }
}

async function seedPeople(prisma: PrismaClient): Promise<void> {
  for (const person of SEED_PEOPLE) {
    const department = await prisma.department.findUniqueOrThrow({
      where: { name: person.department },
    });
    const data = {
      documentType: IdentityDocumentType.Dni,
      documentNumber: person.documentNumber,
      firstName: person.firstName,
      lastName1: person.lastName1,
      lastName2: person.lastName2,
      departmentId: department.id,
      isAdmin: person.isAdmin,
    };
    const existing = await prisma.person.findFirst({
      where: { email: person.email, status: PersonStatus.Active },
    });
    if (existing) await prisma.person.update({ where: { id: existing.id }, data });
    else await prisma.person.create({ data: { ...data, email: person.email } });
  }
}

async function assignManagers(prisma: PrismaClient): Promise<void> {
  for (const [departmentName, email] of Object.entries(SEED_MANAGERS)) {
    const manager = await prisma.person.findFirstOrThrow({
      where: { email, status: PersonStatus.Active },
    });
    await prisma.department.update({
      where: { name: departmentName },
      data: { managerId: manager.id },
    });
  }
}

async function seedCatalogs(prisma: PrismaClient): Promise<void> {
  for (const type of DOCUMENT_TYPES) {
    await prisma.documentType.upsert({ where: { id: type.id }, update: type, create: type });
  }
  for (const type of EXPENSE_TYPES) {
    const existing = await prisma.expenseType.findFirst({ where: { name: type.name } });
    if (existing) await prisma.expenseType.update({ where: { id: existing.id }, data: type });
    else await prisma.expenseType.create({ data: type });
  }
  for (const breakdown of BREAKDOWNS) {
    await prisma.budgetBreakdown.upsert({
      where: { id: breakdown.id },
      update: { name: breakdown.name },
      create: { id: breakdown.id, name: breakdown.name },
    });
    for (const [index, name] of breakdown.lines.entries()) {
      const key = { breakdownId: breakdown.id, id: index + 1 };
      await prisma.budgetLine.upsert({
        where: { breakdownId_id: key },
        update: { name },
        create: { ...key, name },
      });
    }
  }
}

async function seedParameters(prisma: PrismaClient): Promise<void> {
  for (const [key, value] of Object.entries(DEFAULT_PARAMETERS)) {
    await prisma.parameter.upsert({ where: { key }, update: {}, create: { key, value } });
  }
}

async function seedBudget(prisma: PrismaClient, period: number): Promise<void> {
  const departments = await prisma.department.findMany();
  for (const department of departments) {
    for (const breakdown of BREAKDOWNS) {
      await prisma.departmentBudget.upsert({
        where: {
          period_departmentId_breakdownId: {
            period,
            departmentId: department.id,
            breakdownId: breakdown.id,
          },
        },
        update: {},
        create: { period, departmentId: department.id, breakdownId: breakdown.id },
      });
      for (const [index] of breakdown.lines.entries()) {
        const key = {
          period,
          departmentId: department.id,
          breakdownId: breakdown.id,
          lineId: index + 1,
        };
        await prisma.departmentBudgetLine.upsert({
          where: { period_departmentId_breakdownId_lineId: key },
          update: {},
          create: { ...key, allocated: SEED_ALLOCATION },
        });
      }
    }
  }
}
