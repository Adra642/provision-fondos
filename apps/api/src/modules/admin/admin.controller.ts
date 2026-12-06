import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  type BudgetLineRow,
  type BudgetLineUpsert,
  budgetLineUpsertSchema,
  budgetStatusSchema,
  type Department,
  type DepartmentUpdate,
  departmentCreateSchema,
  departmentUpdateSchema,
  Role,
  type User,
  type UserUpdate,
  userUpdateSchema,
} from '@provision/shared';
import { z } from 'zod';
import { Roles } from '../../auth/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { Clock, currentPeriod } from '../../common/time/clock';
import { AdminService } from './admin.service';

/** Administration endpoints; every route is restricted to the Administrator role. */
@ApiTags('admin')
@ApiBearerAuth()
@Controller()
export class AdminController {
  constructor(
    private readonly service: AdminService,
    private readonly clock: Clock,
  ) {}

  @Get('users')
  @Roles(Role.Admin)
  users(): Promise<User[]> {
    return this.service.listUsers();
  }

  @Patch('users/:id')
  @Roles(Role.Admin)
  updateUser(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(userUpdateSchema)) body: UserUpdate,
  ): Promise<User> {
    return this.service.updateUser(id, body);
  }

  @Post('users/:id/rehire')
  @HttpCode(200)
  @Roles(Role.Admin)
  rehire(@Param('id', ParseIntPipe) id: number): Promise<User> {
    return this.service.rehireUser(id);
  }

  @Get('departments')
  @Roles(Role.Admin)
  departments(): Promise<Department[]> {
    return this.service.listDepartments();
  }

  @Post('departments')
  @Roles(Role.Admin)
  createDepartment(
    @Body(new ZodValidationPipe(departmentCreateSchema)) body: { name: string },
  ): Promise<Department> {
    return this.service.createDepartment(body.name);
  }

  @Patch('departments/:id')
  @Roles(Role.Admin)
  updateDepartment(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(departmentUpdateSchema)) body: DepartmentUpdate,
  ): Promise<Department> {
    return this.service.updateDepartment(id, body);
  }

  @Get('budgets')
  @Roles(Role.Admin, Role.Control)
  budgets(@Query('period') period?: string): Promise<BudgetLineRow[]> {
    const year = period ? Number(period) : currentPeriod(this.clock.now());
    return this.service.listBudgets(
      Number.isInteger(year) ? year : currentPeriod(this.clock.now()),
    );
  }

  @Put('budgets/lines')
  @HttpCode(204)
  @Roles(Role.Admin)
  async upsertLine(
    @Body(new ZodValidationPipe(budgetLineUpsertSchema)) body: BudgetLineUpsert,
  ): Promise<void> {
    await this.service.upsertBudgetLine(body);
  }

  @Patch('budgets/status')
  @HttpCode(204)
  @Roles(Role.Admin)
  async status(
    @Body(new ZodValidationPipe(budgetStatusSchema)) body: z.infer<typeof budgetStatusSchema>,
  ): Promise<void> {
    await this.service.setPeriodStatus(
      body.period,
      body.departmentId,
      body.breakdownId,
      body.status,
    );
  }
}
