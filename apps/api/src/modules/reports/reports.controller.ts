import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type Dashboard,
  type ReportFilter,
  type RequestsReport,
  reportFilterSchema,
  type SettlementsReport,
} from '@provision/shared';
import type { CurrentUser as CurrentUserType } from '../../auth/auth.types';
import { BUSINESS_ROLES, CurrentUser, Roles } from '../../auth/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ReportsService } from './reports.service';

const filterPipe = new ZodValidationPipe(reportFilterSchema);

/** Thin HTTP layer of the reports: roles and filter validation only. */
@ApiTags('reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  @Get('requests')
  @Roles(...BUSINESS_ROLES)
  @ApiOperation({ summary: 'Request totals by status, department and line, within the scope' })
  requests(
    @CurrentUser() user: CurrentUserType,
    @Query(filterPipe) filter: ReportFilter,
  ): Promise<RequestsReport> {
    return this.service.requests(user, filter);
  }

  @Get('settlements')
  @Roles(...BUSINESS_ROLES)
  @ApiOperation({ summary: 'Settlement totals, reimbursements and deductions, within the scope' })
  settlements(
    @CurrentUser() user: CurrentUserType,
    @Query(filterPipe) filter: ReportFilter,
  ): Promise<SettlementsReport> {
    return this.service.settlements(user, filter);
  }

  @Get('dashboard')
  @Roles(...BUSINESS_ROLES)
  @ApiOperation({ summary: 'Dashboard cards: executed, in progress, observed, cancelled' })
  dashboard(
    @CurrentUser() user: CurrentUserType,
    @Query(filterPipe) filter: ReportFilter,
  ): Promise<Dashboard> {
    return this.service.dashboard(user, filter);
  }
}
