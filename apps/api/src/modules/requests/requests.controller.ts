import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  RequestAction as Action,
  type ObservationInput,
  observationInputSchema,
  type RequestDetail,
  type RequestInput,
  type RequestOptions,
  type RequestSummary,
  Role,
  requestInputSchema,
} from '@provision/shared';
import type { CurrentUser as CurrentUserType } from '../../auth/auth.types';
import { CurrentUser, Roles } from '../../auth/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { RequestsService } from './requests.service';

const ANY_BUSINESS_ROLE = [Role.General, Role.AreaManager, Role.Control, Role.Treasury, Role.Admin];

/** Thin HTTP layer of funds requests: routing, roles and validation only. */
@ApiTags('requests')
@ApiBearerAuth()
@Controller('requests')
export class RequestsController {
  constructor(private readonly service: RequestsService) {}

  @Get()
  @Roles(...ANY_BUSINESS_ROLE)
  @ApiOperation({
    summary: 'List requests in the caller scope; inbox=true keeps those awaiting action',
  })
  list(
    @CurrentUser() user: CurrentUserType,
    @Query('inbox') inbox?: string,
  ): Promise<RequestSummary[]> {
    return this.service.list(user, inbox === 'true');
  }

  @Get('options')
  @Roles(Role.General)
  @ApiOperation({ summary: 'Budget lines and limits for the new request form' })
  options(@CurrentUser() user: CurrentUserType): Promise<RequestOptions> {
    return this.service.options(user);
  }

  @Post()
  @Roles(Role.General)
  @ApiOperation({ summary: 'Create a request in Editing' })
  create(
    @CurrentUser() user: CurrentUserType,
    @Body(new ZodValidationPipe(requestInputSchema)) body: RequestInput,
  ): Promise<RequestDetail> {
    return this.service.create(user, body);
  }

  @Get(':id')
  @Roles(...ANY_BUSINESS_ROLE)
  @ApiOperation({ summary: 'Request detail with history and observations' })
  get(
    @CurrentUser() user: CurrentUserType,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<RequestDetail> {
    return this.service.get(user, id);
  }

  @Put(':id')
  @Roles(Role.General)
  @ApiOperation({ summary: 'Edit a request in Editing or Observed' })
  update(
    @CurrentUser() user: CurrentUserType,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(requestInputSchema)) body: RequestInput,
  ): Promise<RequestDetail> {
    return this.service.update(user, id, body);
  }

  @Post(':id/approve')
  @HttpCode(200)
  @Roles(Role.AreaManager)
  approve(@CurrentUser() user: CurrentUserType, @Param('id', ParseIntPipe) id: number) {
    return this.service.perform(user, id, Action.Approve);
  }

  @Post(':id/observe')
  @HttpCode(200)
  @Roles(Role.AreaManager)
  observe(
    @CurrentUser() user: CurrentUserType,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(observationInputSchema)) body: ObservationInput,
  ) {
    return this.service.perform(user, id, Action.Observe, body.text);
  }

  @Post(':id/reject')
  @HttpCode(200)
  @Roles(Role.AreaManager)
  reject(@CurrentUser() user: CurrentUserType, @Param('id', ParseIntPipe) id: number) {
    return this.service.perform(user, id, Action.Reject);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  @Roles(Role.General)
  cancel(@CurrentUser() user: CurrentUserType, @Param('id', ParseIntPipe) id: number) {
    return this.service.perform(user, id, Action.Cancel);
  }

  @Post(':id/authorize')
  @HttpCode(200)
  @Roles(Role.Control)
  authorize(@CurrentUser() user: CurrentUserType, @Param('id', ParseIntPipe) id: number) {
    return this.service.perform(user, id, Action.Authorize);
  }

  @Post(':id/deliver')
  @HttpCode(200)
  @Roles(Role.Treasury)
  deliver(@CurrentUser() user: CurrentUserType, @Param('id', ParseIntPipe) id: number) {
    return this.service.perform(user, id, Action.Deliver);
  }
}
