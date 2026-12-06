import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UnprocessableEntityException,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  SettlementAction as Action,
  type ObservationInput,
  observationInputSchema,
  RECEIPT_MAX_BYTES,
  type ReceiptLink,
  Role,
  type SettlementAuthorizeInput,
  type SettlementDetail,
  type SettlementLineInput,
  type SettlementOptions,
  type SettlementSummary,
  settlementAuthorizeInputSchema,
  settlementLineInputSchema,
} from '@provision/shared';
import type { CurrentUser as CurrentUserType } from '../../auth/auth.types';
import { CurrentUser, Roles } from '../../auth/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { SettlementsService } from './settlements.service';

const ANY_BUSINESS_ROLE = [Role.General, Role.AreaManager, Role.Control, Role.Admin];

/** Thin HTTP layer of settlements: routing, roles and validation only. */
@ApiTags('settlements')
@ApiBearerAuth()
@Controller('settlements')
export class SettlementsController {
  constructor(private readonly service: SettlementsService) {}

  @Get()
  @Roles(...ANY_BUSINESS_ROLE)
  @ApiOperation({
    summary: 'List settlements in the caller scope; inbox=true keeps those awaiting action',
  })
  list(
    @CurrentUser() user: CurrentUserType,
    @Query('inbox') inbox?: string,
  ): Promise<SettlementSummary[]> {
    return this.service.list(user, inbox === 'true');
  }

  @Get('options')
  @Roles(Role.General)
  @ApiOperation({ summary: 'Document and expense types for the document form' })
  options(): Promise<SettlementOptions> {
    return this.service.options();
  }

  @Get(':id')
  @Roles(...ANY_BUSINESS_ROLE)
  @ApiOperation({ summary: 'Settlement detail with documents, totals and history' })
  get(
    @CurrentUser() user: CurrentUserType,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<SettlementDetail> {
    return this.service.get(user, id);
  }

  @Post(':id/lines')
  @Roles(Role.General)
  @ApiOperation({ summary: 'Add a document (Editing, or Observed by the area)' })
  addLine(
    @CurrentUser() user: CurrentUserType,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(settlementLineInputSchema)) body: SettlementLineInput,
  ): Promise<SettlementDetail> {
    return this.service.addLine(user, id, body);
  }

  @Delete(':id/lines/:line')
  @Roles(Role.General)
  @ApiOperation({ summary: 'Remove an active document' })
  deleteLine(
    @CurrentUser() user: CurrentUserType,
    @Param('id', ParseIntPipe) id: number,
    @Param('line', ParseIntPipe) line: number,
  ): Promise<SettlementDetail> {
    return this.service.deleteLine(user, id, line);
  }

  @Post(':id/lines/:line/receipt')
  @Roles(Role.General)
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload the receipt (PDF, JPG or PNG, 5 MB)' })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: RECEIPT_MAX_BYTES, files: 1 } }))
  uploadReceipt(
    @CurrentUser() user: CurrentUserType,
    @Param('id', ParseIntPipe) id: number,
    @Param('line', ParseIntPipe) line: number,
    @UploadedFile() file?: { buffer: Buffer },
  ): Promise<SettlementDetail> {
    if (!file) throw new UnprocessableEntityException('Send the receipt in the "file" field');
    return this.service.uploadReceipt(user, id, line, file);
  }

  @Get(':id/lines/:line/receipt')
  @Roles(...ANY_BUSINESS_ROLE)
  @ApiOperation({ summary: 'Short-lived signed link to the receipt' })
  receipt(
    @CurrentUser() user: CurrentUserType,
    @Param('id', ParseIntPipe) id: number,
    @Param('line', ParseIntPipe) line: number,
  ): Promise<ReceiptLink> {
    return this.service.receiptLink(user, id, line);
  }

  @Post(':id/lines/:line/reject')
  @HttpCode(200)
  @Roles(Role.Control)
  @ApiOperation({ summary: 'Control de Gestión rejects a document (settlement sent to Control)' })
  rejectLine(
    @CurrentUser() user: CurrentUserType,
    @Param('id', ParseIntPipe) id: number,
    @Param('line', ParseIntPipe) line: number,
  ): Promise<SettlementDetail> {
    return this.service.rejectLine(user, id, line);
  }

  @Post(':id/edit')
  @HttpCode(200)
  @Roles(Role.General)
  @ApiOperation({ summary: 'Take back an observed settlement to edit it' })
  edit(@CurrentUser() user: CurrentUserType, @Param('id', ParseIntPipe) id: number) {
    return this.service.perform(user, id, Action.Edit);
  }

  @Post(':id/submit')
  @HttpCode(200)
  @Roles(Role.General)
  submit(@CurrentUser() user: CurrentUserType, @Param('id', ParseIntPipe) id: number) {
    return this.service.perform(user, id, Action.Submit);
  }

  @Post(':id/approve')
  @HttpCode(200)
  @Roles(Role.AreaManager)
  approve(@CurrentUser() user: CurrentUserType, @Param('id', ParseIntPipe) id: number) {
    return this.service.perform(user, id, Action.Approve);
  }

  @Post(':id/observe')
  @HttpCode(200)
  @Roles(Role.AreaManager, Role.Control)
  @ApiOperation({ summary: 'Observe: the area manager on 5, Control de Gestión on 6' })
  observe(
    @CurrentUser() user: CurrentUserType,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(observationInputSchema)) body: ObservationInput,
  ) {
    return this.service.perform(user, id, Action.Observe, body.text);
  }

  @Post(':id/reject')
  @HttpCode(200)
  @Roles(Role.AreaManager, Role.Control)
  @ApiOperation({ summary: 'Reject: the area manager on 5, Control de Gestión on 6' })
  reject(@CurrentUser() user: CurrentUserType, @Param('id', ParseIntPipe) id: number) {
    return this.service.perform(user, id, Action.Reject);
  }

  @Post(':id/authorize')
  @HttpCode(200)
  @Roles(Role.Control)
  @ApiOperation({
    summary: 'Control de Gestión authorizes: assigns budget lines, closes and posts the entries',
  })
  authorize(
    @CurrentUser() user: CurrentUserType,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(settlementAuthorizeInputSchema)) body: SettlementAuthorizeInput,
  ) {
    return this.service.authorize(user, id, body);
  }

  @Post(':id/revert')
  @HttpCode(200)
  @Roles(Role.AreaManager)
  revert(@CurrentUser() user: CurrentUserType, @Param('id', ParseIntPipe) id: number) {
    return this.service.perform(user, id, Action.Revert);
  }

  @Post(':id/send')
  @HttpCode(200)
  @Roles(Role.AreaManager)
  @ApiOperation({ summary: 'Send to Control (from Approved, or resend after its observations)' })
  send(@CurrentUser() user: CurrentUserType, @Param('id', ParseIntPipe) id: number) {
    return this.service.perform(user, id, Action.Send);
  }

  @Post(':id/return')
  @HttpCode(200)
  @Roles(Role.AreaManager)
  @ApiOperation({ summary: 'Give an observed settlement back to the requester' })
  returnToRequester(@CurrentUser() user: CurrentUserType, @Param('id', ParseIntPipe) id: number) {
    return this.service.perform(user, id, Action.Return);
  }
}
