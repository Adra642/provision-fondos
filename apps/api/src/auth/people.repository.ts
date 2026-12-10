import { Injectable } from '@nestjs/common';
import { PersonStatus, SettlementStatus } from '@provision/shared';
import { PrismaService } from '../prisma/prisma.service';

/** A person with the department facts the API needs. */
export interface PersonRecord {
  id: number;
  email: string;
  firstName: string | null;
  lastName1: string | null;
  lastName2: string | null;
  status: number;
  isAdmin: boolean;
  departmentId: number | null;
  departmentName: string | null;
  managedDepartmentId: number | null;
  managedDepartmentName: string | null;
}

const include = { department: true, managedDepartment: true } as const;

/** Repository: the only place that reads or writes `persona` for authentication. */
@Injectable()
export class PeopleRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByAuthUserId(authUserId: string): Promise<PersonRecord | null> {
    const row = await this.prisma.person.findUnique({ where: { authUserId }, include });
    return row ? this.toRecord(row) : null;
  }

  /** Links an Auth user to the active person with that email if it has no link yet. */
  async linkByEmail(authUserId: string, email: string): Promise<PersonRecord | null> {
    const candidate = await this.prisma.person.findFirst({
      where: {
        email: { equals: email, mode: 'insensitive' },
        status: PersonStatus.Active,
        authUserId: null,
      },
    });
    if (!candidate) return null;
    const row = await this.prisma.person.update({
      where: { id: candidate.id },
      data: { authUserId },
      include,
    });
    return this.toRecord(row);
  }

  /** True when an active person already uses this email (linked to some Auth user). */
  async activeEmailExists(email: string): Promise<boolean> {
    const count = await this.prisma.person.count({
      where: { email: { equals: email, mode: 'insensitive' }, status: PersonStatus.Active },
    });
    return count > 0;
  }

  /** Creates a person without department; they stay Pending until an admin completes the signup. */
  async createPending(authUserId: string, email: string): Promise<PersonRecord> {
    const row = await this.prisma.person.create({ data: { authUserId, email }, include });
    return this.toRecord(row);
  }

  /** Active people of the department, leaving one person out. */
  countOtherMembers(departmentId: number, personId: number): Promise<number> {
    return this.prisma.person.count({
      where: { departmentId, status: PersonStatus.Active, id: { not: personId } },
    });
  }

  /** Settlements of the department's people that are neither authorized nor rejected. */
  countOpenSettlements(departmentId: number): Promise<number> {
    return this.prisma.settlement.count({
      where: {
        status: { notIn: [SettlementStatus.Authorized, SettlementStatus.Rejected] },
        request: { requester: { departmentId } },
      },
    });
  }

  private toRecord(row: {
    id: number;
    email: string;
    firstName: string | null;
    lastName1: string | null;
    lastName2: string | null;
    status: number;
    isAdmin: boolean;
    departmentId: number | null;
    department: { name: string } | null;
    managedDepartment: { id: number; name: string } | null;
  }): PersonRecord {
    return {
      id: row.id,
      email: row.email,
      firstName: row.firstName,
      lastName1: row.lastName1,
      lastName2: row.lastName2,
      status: row.status,
      isAdmin: row.isAdmin,
      departmentId: row.departmentId,
      departmentName: row.department?.name ?? null,
      managedDepartmentId: row.managedDepartment?.id ?? null,
      managedDepartmentName: row.managedDepartment?.name ?? null,
    };
  }
}
