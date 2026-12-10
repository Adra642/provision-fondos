import { ApiRequestError } from '../api/client';
import { es } from '../i18n/es';

/** Spanish text for an error from an action. 422 budget errors include the balance. */
export function actionErrorText(error: unknown): string {
  if (!(error instanceof ApiRequestError)) return es.errors.unknown;
  const details = error.body?.details as { available?: string; requested?: string } | undefined;
  if (error.status === 422 && details?.available !== undefined) {
    return `${es.errors.insufficientBudget} (${es.errors.available}: ${details.available} €, ${es.errors.requested}: ${details.requested} €)`;
  }
  if (error.status === 0) return es.errors.network;
  if (error.status === 403) return es.errors.forbidden;
  if (error.status === 413) return es.errors.tooLarge;
  if (error.status === 404) return es.errors.notFound;
  if (error.status === 409) return es.errors.conflict;
  if (error.status === 422) return `${es.errors.rule}: ${ruleText(error.message)}`;
  if (error.status === 400) return es.errors.invalid;
  return es.errors.unknown;
}

const RULES: [RegExp, string][] = [
  [/no manager/i, es.errors.rules.noManager],
  [/observation is required/i, es.errors.rules.observationRequired],
  [/budget line is not in/i, es.errors.rules.lineNotInBudget],
  [/spend days/i, es.errors.rules.spendDays],
  [/reassign the department manager/i, es.errors.rules.reassignManager],
  [/another active record/i, es.errors.rules.emailTaken],
  [/department does not exist/i, es.errors.rules.departmentMissing],
  [/budget line does not exist/i, es.errors.rules.lineMissing],
  [/lower than the amount already used/i, es.errors.rules.totalBelowUsed],
  [/active member of the department/i, es.errors.rules.managerMustBeMember],
  [/at least one document/i, es.errors.rules.noDocuments],
  [/outside the allowed limit/i, es.errors.rules.outOfLimit],
  [/Only active expense documents|assigned more than once/i, es.errors.rules.assignmentInvalid],
  [/not in the department budget/i, es.errors.rules.budgetLineMissing],
  [/Invalid value for/i, es.errors.rules.parameterInvalid],
  [/document type is in use/i, es.errors.rules.typeInUse],
  [/VAT exceeds/i, es.errors.rules.vatExceedsTotal],
  [/carries no VAT/i, es.errors.rules.noVatAllowed],
  [/expense type is required/i, es.errors.rules.expenseTypeRequired],
  [/unknown (document|expense) type/i, es.errors.rules.unknownCatalog],
  [/PDF, JPG or PNG/i, es.errors.rules.fileType],
];

function ruleText(message: string): string {
  return RULES.find(([pattern]) => pattern.test(message))?.[1] ?? es.errors.rules.other;
}
