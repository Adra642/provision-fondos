import {
  type SettlementDetail,
  type SettlementOptions,
  settlementDetailSchema,
  settlementLineInputSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { icon } from '../../components/icons';
import { actionErrorText } from '../../components/messages';
import { showToast } from '../../components/toast';
import { buttonClass, inputClass, setBusy } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import { errorBox } from '../auth-form';

function labelled(label: string, id: string, control: HTMLElement, hint?: string): HTMLElement {
  const children: Node[] = [
    el('label', { class: 'block text-sm font-medium', text: label, attrs: { for: id } }),
    control,
  ];
  if (hint) children.push(el('p', { class: 'text-xs text-muted', text: hint }));
  return el('div', {}, children);
}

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
  const type = el('select', { class: inputClass, attrs: { id: 'documentType' } }, [
    el('option', { text: es.settlements.line.chooseType, attrs: { value: '' } }),
    ...options.documentTypes.map((t) =>
      el('option', { text: t.name, attrs: { value: String(t.id) } }),
    ),
  ]);
  const documentNumber = el('input', {
    class: inputClass,
    attrs: { id: 'documentNumber', maxlength: '30', type: 'text' },
  });
  const date = el('input', { class: inputClass, attrs: { id: 'documentDate', type: 'date' } });
  const total = el('input', {
    class: inputClass,
    attrs: { id: 'totalAmount', inputmode: 'decimal', type: 'text' },
  });
  const vat = el('input', {
    class: inputClass,
    attrs: { id: 'vatAmount', inputmode: 'decimal', type: 'text' },
  });
  vat.value = '0';
  const expense = el('select', { class: inputClass, attrs: { id: 'expenseType' } }, [
    el('option', { text: es.settlements.line.chooseExpense, attrs: { value: '' } }),
    ...options.expenseTypes.map((t) =>
      el('option', { text: t.name, attrs: { value: String(t.id) } }),
    ),
  ]);
  const description = el('input', {
    class: inputClass,
    attrs: { id: 'description', maxlength: '500', type: 'text' },
  });
  const submit = el('button', {
    class: buttonClass(),
    text: es.settlements.line.add,
    attrs: { type: 'submit' },
  });
  submit.prepend(icon('add'));

  const vatRow = labelled(es.settlements.line.vat, 'vatAmount', vat);
  const vatHelp = el('p', {
    class: 'hidden text-xs text-muted',
    text: es.settlements.line.vatHelp,
  });
  vatRow.append(vatHelp);
  const expenseRow = labelled(es.settlements.line.expenseType, 'expenseType', expense);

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

  const form = el(
    'form',
    { class: 'space-y-3 rounded-xl border bg-surface p-4 shadow-sm', attrs: { novalidate: '' } },
    [
      el('h3', { class: 'text-lg font-medium', text: es.settlements.line.addTitle }),
      labelled(es.settlements.line.type, 'documentType', type),
      labelled(es.settlements.line.documentNumber, 'documentNumber', documentNumber),
      labelled(es.settlements.line.date, 'documentDate', date),
      labelled(es.settlements.line.total, 'totalAmount', total, es.settlements.line.amountHelp),
      vatRow,
      expenseRow,
      labelled(es.settlements.line.description, 'description', description),
      message,
      submit,
    ],
  );

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    message.textContent = '';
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
      message.textContent = es.settlements.line.invalid;
      return;
    }
    setBusy(submit, true);
    api.post(`/settlements/${settlementId}/lines`, settlementDetailSchema, parsed.data).then(
      (detail) => {
        showToast(es.toast.lineAdded);
        onSaved(detail);
      },
      (failure: unknown) => {
        message.textContent = actionErrorText(failure);
        setBusy(submit, false);
      },
    );
  });
  return form;
}
