import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  type DocumentTypeInput,
  type DocumentTypeUpdate,
  type DocumentTypeView,
  documentTypeInputSchema,
  documentTypeUpdateSchema,
  type ExpenseTypeInput,
  type ExpenseTypeUpdate,
  type ExpenseTypeView,
  expenseTypeInputSchema,
  expenseTypeUpdateSchema,
  type ParameterUpdate,
  type ParameterView,
  parameterUpdateSchema,
  Role,
} from '@provision/shared';
import { Roles } from '../../auth/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CatalogsService } from './catalogs.service';

const ANY_BUSINESS_ROLE = [Role.General, Role.AreaManager, Role.Control, Role.Treasury, Role.Admin];

/** Catalogs and parameters: anyone reads the catalogs, only the Administrator changes them. */
@ApiTags('catalogs')
@ApiBearerAuth()
@Controller()
export class CatalogsController {
  constructor(private readonly service: CatalogsService) {}

  @Get('document-types')
  @Roles(...ANY_BUSINESS_ROLE)
  documentTypes(): Promise<DocumentTypeView[]> {
    return this.service.documentTypes();
  }

  @Post('document-types')
  @Roles(Role.Admin)
  createDocumentType(
    @Body(new ZodValidationPipe(documentTypeInputSchema)) body: DocumentTypeInput,
  ): Promise<DocumentTypeView> {
    return this.service.createDocumentType(body);
  }

  @Patch('document-types/:id')
  @Roles(Role.Admin)
  updateDocumentType(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(documentTypeUpdateSchema)) body: DocumentTypeUpdate,
  ): Promise<DocumentTypeView> {
    return this.service.updateDocumentType(id, body);
  }

  @Get('expense-types')
  @Roles(...ANY_BUSINESS_ROLE)
  expenseTypes(): Promise<ExpenseTypeView[]> {
    return this.service.expenseTypes();
  }

  @Post('expense-types')
  @Roles(Role.Admin)
  createExpenseType(
    @Body(new ZodValidationPipe(expenseTypeInputSchema)) body: ExpenseTypeInput,
  ): Promise<ExpenseTypeView> {
    return this.service.createExpenseType(body);
  }

  @Patch('expense-types/:id')
  @Roles(Role.Admin)
  updateExpenseType(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(expenseTypeUpdateSchema)) body: ExpenseTypeUpdate,
  ): Promise<ExpenseTypeView> {
    return this.service.updateExpenseType(id, body);
  }

  @Get('parameters')
  @Roles(Role.Admin)
  parameters(): Promise<ParameterView[]> {
    return this.service.parameters();
  }

  @Put('parameters/:key')
  @Roles(Role.Admin)
  updateParameter(
    @Param('key') key: string,
    @Body(new ZodValidationPipe(parameterUpdateSchema)) body: ParameterUpdate,
  ): Promise<ParameterView> {
    return this.service.updateParameter(key, body.value);
  }
}
