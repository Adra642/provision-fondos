import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/client';
import { PrismaService } from '../../prisma/prisma.service';

const personInclude = { department: true, managedDepartment: true } satisfies Prisma.PersonInclude;
export type PersonRow = Prisma.PersonGetPayload<{ include: typeof personInclude }>;

/** Repository for the administration screens: people, departments and budgets. */
@Injectable()
export class AdminRepository {
  constructor(private readonly prisma: PrismaService) {}

  // People
  listPeople(): Promise<PersonRow[]> {
    return this.prisma.person.findMany({ include: personInclude, orderBy: { id: 'asc' } });
  }

  findPerson(id: number): Promise<PersonRow | null> {
    return this.prisma.person.findUnique({ where: { id }, include: personInclude });
  }

  updatePerson(id: number, data: Prisma.PersonUncheckedUpdateInput): Promise<PersonRow> {
    return this.prisma.person.update({ where: { id }, data, include: personInclude });
  }

  /** Marks the old person inactive and creates the new one with the access link, atomically. */
  rehire(old: PersonRow): Promise<PersonRow> {
    return this.prisma.$transaction(async (tx) => {
      await tx.person.update({ where: { id: old.id }, data: { status: 1, authUserId: null } });
      return tx.person.create({
        data: {
          email: old.email,
          authUserId: old.authUserId,
          documentType: old.documentType,
          documentNumber: old.documentNumber,
          firstName: old.firstName,
          lastName1: old.lastName1,
          lastName2: old.lastName2,
          departmentId: old.departmentId,
          isAdmin: old.isAdmin,
        },
        include: personInclude,
      });
    });
  }

  // Departments
  departments() {
    return this.prisma.department.findMany({
      include: { manager: true, _count: { select: { members: { where: { status: 0 } } } } },
      orderBy: { id: 'asc' },
    });
  }

  findDepartment(id: number) {
    return this.prisma.department.findUnique({ where: { id } });
  }

  findDepartmentByName(name: string) {
    return this.prisma.department.findUnique({ where: { name } });
  }

  createDepartment(name: string) {
    return this.prisma.department.create({ data: { name } });
  }

  updateDepartment(id: number, data: Prisma.DepartmentUncheckedUpdateInput) {
    return this.prisma.department.update({ where: { id }, data });
  }

  // Budgets
  budgetRows(period: number, departmentId: number) {
    return this.prisma.departmentBudgetLine.findMany({
      where: { period, departmentId },
      include: { budget: { include: { department: true, breakdown: true } }, line: true },
      orderBy: [{ departmentId: 'asc' }, { breakdownId: 'asc' }, { lineId: 'asc' }],
    });
  }

  budgetLine(period: number, departmentId: number, breakdownId: number, lineId: number) {
    return this.prisma.departmentBudgetLine.findUnique({
      where: {
        period_departmentId_breakdownId_lineId: { period, departmentId, breakdownId, lineId },
      },
    });
  }

  catalogLineExists(breakdownId: number, lineId: number) {
    return this.prisma.budgetLine.count({ where: { breakdownId, id: lineId } });
  }

  upsertBudgetLine(
    key: { period: number; departmentId: number; breakdownId: number; lineId: number },
    allocated: string,
    extension: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      await tx.departmentBudget.upsert({
        where: {
          period_departmentId_breakdownId: {
            period: key.period,
            departmentId: key.departmentId,
            breakdownId: key.breakdownId,
          },
        },
        update: {},
        create: {
          period: key.period,
          departmentId: key.departmentId,
          breakdownId: key.breakdownId,
        },
      });
      await tx.departmentBudgetLine.upsert({
        where: { period_departmentId_breakdownId_lineId: key },
        update: { allocated, extension },
        create: { ...key, allocated, extension },
      });
    });
  }

  async setPeriodStatus(period: number, departmentId: number, breakdownId: number, status: number) {
    const result = await this.prisma.departmentBudget.updateMany({
      where: { period, departmentId, breakdownId },
      data: { status },
    });
    return result.count;
  }
}
