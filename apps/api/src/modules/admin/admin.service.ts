import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  type BudgetLineRow,
  type BudgetLineUpsert,
  type Department,
  type DepartmentUpdate,
  PersonStatus,
  type User,
  type UserUpdate,
} from '@provision/shared';
import { Prisma } from '../../generated/client';
import { AdminRepository, type PersonRow } from './admin.repository';

function toUser(row: PersonRow): User {
  return {
    id: row.id,
    email: row.email,
    firstName: row.firstName,
    lastName1: row.lastName1,
    lastName2: row.lastName2,
    documentType: row.documentType,
    documentNumber: row.documentNumber,
    departmentId: row.departmentId,
    departmentName: row.department?.name ?? null,
    isAdmin: row.isAdmin,
    status: row.status,
    managesDepartment: row.managedDepartment !== null,
    hasAccess: row.authUserId !== null,
  };
}

const personName = (p: { firstName: string | null; lastName1: string | null; email: string }) =>
  [p.firstName, p.lastName1].filter(Boolean).join(' ') || p.email;

/** Administration rules for people, departments and budgets (admin only). */
@Injectable()
export class AdminService {
  constructor(private readonly repository: AdminRepository) {}

  async listUsers(): Promise<User[]> {
    return (await this.repository.listPeople()).map(toUser);
  }

  /**
   * Updates a person. Business rule: someone who manages a department must stay active
   * and in that department; reassign the manager first.
   * Errors: 404, 422.
   */
  async updateUser(id: number, input: UserUpdate): Promise<User> {
    const person = await this.repository.findPerson(id);
    if (!person) throw new NotFoundException('Person not found');
    if (person.managedDepartment) {
      const leaves =
        input.departmentId !== undefined && input.departmentId !== person.managedDepartment.id;
      if (leaves || input.status === PersonStatus.Inactive) {
        throw new UnprocessableEntityException('Reassign the department manager first');
      }
    }
    if (input.departmentId) {
      if (!(await this.repository.findDepartment(input.departmentId))) {
        throw new UnprocessableEntityException('Department does not exist');
      }
    }
    const { departmentId, isAdmin, status, ...identity } = input;
    return toUser(
      await this.repository.updatePerson(id, {
        ...identity,
        ...(departmentId !== undefined && { departmentId }),
        ...(isAdmin !== undefined && { isAdmin }),
        ...(status !== undefined && { status }),
      }),
    );
  }

  /**
   * Re-hire: the old person becomes inactive and a new person (new id) keeps the data and the
   * access link. Errors: 404, 422 when the person manages a department.
   */
  async rehireUser(id: number): Promise<User> {
    const person = await this.repository.findPerson(id);
    if (!person) throw new NotFoundException('Person not found');
    if (person.managedDepartment)
      throw new UnprocessableEntityException('Reassign the department manager first');
    return toUser(await this.repository.rehire(person));
  }

  async listDepartments(): Promise<Department[]> {
    const rows = await this.repository.departments();
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      managerId: row.managerId,
      managerName: row.manager ? personName(row.manager) : null,
      memberCount: row._count.members,
    }));
  }

  /** Errors: 409 when the name is taken. */
  async createDepartment(name: string): Promise<Department> {
    if (await this.repository.findDepartmentByName(name)) {
      throw new ConflictException('A department with that name exists');
    }
    const created = await this.repository.createDepartment(name);
    return {
      id: created.id,
      name: created.name,
      managerId: null,
      managerName: null,
      memberCount: 0,
    };
  }

  /**
   * Renames a department or assigns its manager.
   * Business rule: the manager must be an active person who belongs to that department.
   * Errors: 404, 409, 422.
   */
  async updateDepartment(id: number, input: DepartmentUpdate): Promise<Department> {
    if (!(await this.repository.findDepartment(id)))
      throw new NotFoundException('Department not found');
    if (input.name) {
      const same = await this.repository.findDepartmentByName(input.name);
      if (same && same.id !== id) throw new ConflictException('A department with that name exists');
    }
    if (input.managerId) {
      const manager = await this.repository.findPerson(input.managerId);
      if (!manager || manager.departmentId !== id || manager.status !== PersonStatus.Active) {
        throw new UnprocessableEntityException(
          'The manager must be an active member of the department',
        );
      }
    }
    await this.repository.updateDepartment(id, {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.managerId !== undefined && { managerId: input.managerId }),
    });
    const departments = await this.listDepartments();
    const updated = departments.find((department) => department.id === id);
    if (!updated) throw new NotFoundException('Department not found');
    return updated;
  }

  async listBudgets(period: number, departmentId: number): Promise<BudgetLineRow[]> {
    const rows = await this.repository.budgetRows(period, departmentId);
    return rows.map((row) => ({
      period: row.period,
      departmentId: row.departmentId,
      departmentName: row.budget.department.name,
      breakdownId: row.breakdownId,
      breakdownName: row.budget.breakdown.name,
      lineId: row.lineId,
      lineName: row.line.name,
      allocated: row.allocated.toFixed(2),
      extension: row.extension.toFixed(2),
      used: row.used.toFixed(2),
      available: row.allocated.add(row.extension).sub(row.used).toFixed(2),
      periodStatus: row.budget.status,
    }));
  }

  /**
   * Creates or updates the amounts of a budget line.
   * Business rule: allocated + extension can never drop below what is already used.
   * Errors: 422.
   */
  async upsertBudgetLine(input: BudgetLineUpsert): Promise<void> {
    if (!(await this.repository.findDepartment(input.departmentId))) {
      throw new UnprocessableEntityException('Department does not exist');
    }
    if (!(await this.repository.catalogLineExists(input.breakdownId, input.lineId))) {
      throw new UnprocessableEntityException('Budget line does not exist');
    }
    const key = {
      period: input.period,
      departmentId: input.departmentId,
      breakdownId: input.breakdownId,
      lineId: input.lineId,
    };
    const existing = await this.repository.budgetLine(
      key.period,
      key.departmentId,
      key.breakdownId,
      key.lineId,
    );
    const total = new Prisma.Decimal(input.allocated).add(input.extension);
    if (existing && total.lessThan(existing.used)) {
      throw new UnprocessableEntityException(
        'The total cannot be lower than the amount already used',
      );
    }
    await this.repository.upsertBudgetLine(key, input.allocated, input.extension);
  }

  /** Opens or closes the budget of a department breakdown for a year. Errors: 404. */
  async setPeriodStatus(
    period: number,
    departmentId: number,
    breakdownId: number,
    status: number,
  ): Promise<void> {
    const count = await this.repository.setPeriodStatus(period, departmentId, breakdownId, status);
    if (count === 0) throw new NotFoundException('Budget period not found');
  }
}
