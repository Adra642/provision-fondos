import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import {
  type DocumentTypeInput,
  type DocumentTypeUpdate,
  type DocumentTypeView,
  type ExpenseTypeInput,
  type ExpenseTypeUpdate,
  type ExpenseTypeView,
  isValidParameterValue,
  PARAMETER_VALUE_RULES,
  ParameterKey,
  type ParameterView,
} from '@provision/shared';
import { CatalogsRepository } from './catalogs.repository';

const isParameterKey = (key: string): key is ParameterKey =>
  (Object.values(ParameterKey) as string[]).includes(key);

/**
 * Administration of the catalogs and parameters (decision 0016). Nothing is deleted:
 * expense types are deactivated, and a document type that is in use keeps its VAT and
 * refund behavior so the documents already registered stay valid.
 */
@Injectable()
export class CatalogsService {
  constructor(private readonly repository: CatalogsRepository) {}

  async documentTypes(): Promise<DocumentTypeView[]> {
    const rows = await this.repository.documentTypes();
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      hasVat: row.hasVat,
      isRefund: row.isRefund,
      inUse: row._count.settlementLines > 0,
    }));
  }

  async createDocumentType(input: DocumentTypeInput): Promise<DocumentTypeView> {
    const row = await this.repository.createDocumentType(input);
    return { id: row.id, name: row.name, hasVat: row.hasVat, isRefund: row.isRefund, inUse: false };
  }

  /**
   * Errors: 404 when it does not exist; 422 when a type in use changes its VAT or refund
   * behavior (only the name can change then).
   */
  async updateDocumentType(id: number, input: DocumentTypeUpdate): Promise<DocumentTypeView> {
    const current = await this.repository.documentType(id);
    if (!current) throw new NotFoundException('Document type not found');
    const inUse = current._count.settlementLines > 0;
    const changesBehavior =
      (input.hasVat !== undefined && input.hasVat !== current.hasVat) ||
      (input.isRefund !== undefined && input.isRefund !== current.isRefund);
    if (inUse && changesBehavior) {
      throw new UnprocessableEntityException(
        'The document type is in use: only its name can change',
      );
    }
    const row = await this.repository.updateDocumentType(id, input);
    return { id: row.id, name: row.name, hasVat: row.hasVat, isRefund: row.isRefund, inUse };
  }

  async expenseTypes(): Promise<ExpenseTypeView[]> {
    return this.repository.expenseTypes();
  }

  async createExpenseType(input: ExpenseTypeInput): Promise<ExpenseTypeView> {
    return this.repository.createExpenseType({
      name: input.name,
      accountCode: input.accountCode,
      defaultDescription: input.defaultDescription || null,
    });
  }

  /** Errors: 404 when it does not exist. Deactivating hides it from new documents only. */
  async updateExpenseType(id: number, input: ExpenseTypeUpdate): Promise<ExpenseTypeView> {
    if (!(await this.repository.expenseType(id))) {
      throw new NotFoundException('Expense type not found');
    }
    const { defaultDescription, ...rest } = input;
    return this.repository.updateExpenseType(id, {
      ...rest,
      ...(defaultDescription !== undefined && { defaultDescription: defaultDescription || null }),
    });
  }

  async parameters(): Promise<ParameterView[]> {
    return this.repository.parameters();
  }

  /** Errors: 404 for an unknown key; 422 when the value does not fit the parameter. */
  async updateParameter(key: string, value: string): Promise<ParameterView> {
    if (!isParameterKey(key) || !(await this.repository.parameter(key))) {
      throw new NotFoundException('Parameter not found');
    }
    if (!isValidParameterValue(key, value)) {
      throw new UnprocessableEntityException(
        `Invalid value for ${key}: ${PARAMETER_VALUE_RULES[key].help}`,
      );
    }
    return this.repository.updateParameter(key, value);
  }
}
