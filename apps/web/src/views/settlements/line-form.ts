import {
  type SettlementDetail,
  type SettlementOptions,
  settlementDetailSchema,
  settlementLineInputSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { runAction } from '../../components/action';
import { errorBox, showError } from '../../components/feedback';
import { field, form, input, select } from '../../components/form';
import { button, cardClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';

/**
 * Form to add a document. Fields follow the document type: no VAT input for types
 * without VAT and no expense type for refunds. The body is checked with the shared schema
 * before it is sent; the API repeats every check.
 */
export function buildLineForm(
  api: ApiClient,
  settlementId: number,
  options: SettlementOptions,
  onSaved: (detail: SettlementDetail) => void,
): HTMLElement {
  const message = errorBox();
  const byName = (types: readonly { id: number; name: string }[]) =>
    types.map((t) => ({ value: t.id, label: t.name }));
  const type = select(es.settlements.line.chooseType, byName(options.documentTypes), {
    id: 'documentType',
  });
  const documentNumber = input({ id: 'documentNumber', maxlength: '30' });
  const date = input({ id: 'documentDate', type: 'date' });
  const total = input({ id: 'totalAmount', inputmode: 'decimal' });
  const vat = input({ id: 'vatAmount', inputmode: 'decimal' }, '0');
  const expense = select(es.settlements.line.chooseExpense, byName(options.expenseTypes), {
    id: 'expenseType',
  });
  const description = input({ id: 'description', maxlength: '500' });
  const submit = button(es.settlements.line.add, { type: 'submit', icon: 'add' });

  const vatRow = field(es.settlements.line.vat, 'vatAmount', vat);
  const vatHelp = el('p', {
    class: 'hidden text-xs text-muted',
    text: es.settlements.line.vatHelp,
  });
  vatRow.append(vatHelp);
  const expenseRow = field(es.settlements.line.expenseType, 'expenseType', expense);

  const selectedType = () => options.documentTypes.find((t) => String(t.id) === type.value);
  type.addEventListener('change', () => {
    const chosen = selectedType();
    const noVat = chosen !== undefined && !chosen.hasVat;
    vat.disabled = noVat;
    vatHelp.classList.toggle('hidden', !noVat);
    if (noVat) vat.value = '0';
    expenseRow.classList.toggle('hidden', chosen?.isRefund === true);
    if (chosen?.isRefund) expense.value = '';
  });

  const send = (): void => {
    showError(message, '');
    const parsed = settlementLineInputSchema.safeParse({
      documentTypeId: Number(type.value),
      documentNumber: documentNumber.value,
      documentDate: date.value,
      totalAmount: total.value.trim(),
      vatAmount: vat.value.trim() || '0',
      expenseTypeId: expense.value ? Number(expense.value) : null,
      description: description.value.trim() || null,
    });
    if (!parsed.success) {
      showError(message, es.settlements.line.invalid);
      return;
    }
    runAction({
      call: () =>
        api.post(`/settlements/${settlementId}/lines`, settlementDetailSchema, parsed.data),
      error: message,
      busy: submit,
      success: es.toast.lineAdded,
      done: onSaved,
    });
  };

  const t = es.settlements.line;
  return form(
    `space-y-3 ${cardClass}`,
    [
      el('h3', { class: 'text-lg font-medium', text: t.addTitle }),
      field(t.type, 'documentType', type),
      field(t.documentNumber, 'documentNumber', documentNumber),
      field(t.date, 'documentDate', date),
      field(t.total, 'totalAmount', total, { hint: t.amountHelp }),
      vatRow,
      expenseRow,
      field(t.description, 'description', description),
      message,
      submit,
    ],
    send,
  );
}
