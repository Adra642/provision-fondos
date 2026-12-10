import {
  type DocumentTypeView,
  documentTypeInputSchema,
  documentTypeListSchema,
  documentTypeSchema,
  type ExpenseTypeView,
  expenseTypeInputSchema,
  expenseTypeListSchema,
  expenseTypeSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { loadInto } from '../../components/async';
import { icon } from '../../components/icons';
import { actionErrorText } from '../../components/messages';
import { pageTitle } from '../../components/page';
import { renderTable } from '../../components/table';
import { showToast } from '../../components/toast';
import { button, cardClass, inputClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';
import { errorBox, showError } from '../auth-form';

const c = es.catalogs;
const cellClass = 'w-full rounded-lg border px-3 py-1.5';

function textInput(label: string, value = ''): HTMLInputElement {
  const input = el('input', { class: cellClass, attrs: { type: 'text', 'aria-label': label } });
  input.value = value;
  return input;
}

function checkbox(label: string, checked: boolean, disabled = false): HTMLInputElement {
  const input = el('input', {
    class: 'size-4 accent-blue-700',
    attrs: { type: 'checkbox', 'aria-label': label },
  });
  input.checked = checked;
  input.disabled = disabled;
  return input;
}

const saveButton = (): HTMLButtonElement =>
  button(es.common.save, { variant: 'secondary', size: 'sm', icon: 'save' });

/** A labelled field of the "new type" forms, with an optional hint under it. */
function field(
  id: string,
  label: string,
  hint?: string,
  extra = '',
): {
  row: HTMLElement;
  input: HTMLInputElement;
} {
  const input = el('input', { class: inputClass, attrs: { id, type: 'text' } });
  const row = el('div', { class: extra }, [
    el('label', { class: 'block text-sm font-medium', text: label, attrs: { for: id } }),
    input,
    ...(hint ? [el('p', { class: 'mt-1 text-xs text-muted', text: hint })] : []),
  ]);
  return { row, input };
}

const option = (control: HTMLInputElement, label: string): HTMLElement =>
  el(
    'label',
    { class: 'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm' },
    [control, label],
  );

/** The card holding a "new type" form: title, fields, its own error and the add button. */
function newTypeForm(
  title: string,
  fields: HTMLElement[],
  error: HTMLElement,
  submit: () => void,
): HTMLElement {
  const form = el('form', { class: `${cardClass} space-y-3`, attrs: { novalidate: '' } }, [
    el('h3', { class: 'flex items-center gap-2 font-medium' }, [
      icon('add', 'size-5 shrink-0 text-accent'),
      title,
    ]),
    el('div', { class: 'grid gap-3 sm:grid-cols-2' }, fields),
    error,
    el('div', { class: 'flex justify-end' }, [button(c.add, { type: 'submit', icon: 'add' })]),
  ]);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    showError(error, '');
    submit();
  });
  return form;
}

/** Administration of document types and expense types. Nothing is deleted. */
export function adminCatalogsView(api: ApiClient): View {
  return (container) => {
    const error = errorBox();
    const documents = el('div', { class: 'space-y-3' });
    const expenses = el('div', { class: 'space-y-3' });
    container.append(
      el('main', { class: 'mx-auto max-w-5xl space-y-4 p-6' }, [
        pageTitle(c.title, 'tags'),
        error,
        el('h2', { class: 'pt-2 text-xl font-medium', text: c.documentTypes }),
        documents,
        el('h2', { class: 'pt-2 text-xl font-medium', text: c.expenseTypes }),
        expenses,
      ]),
    );
    const report = (ok: string | null, failure?: unknown): void => {
      if (ok) showToast(ok);
      error.textContent = failure ? actionErrorText(failure) : '';
    };
    const stops = [
      loadInto(
        documents,
        () => api.get('/document-types', documentTypeListSchema),
        (target, rows, reload) => target.append(...documentSection(api, rows, report, reload)),
      ),
      loadInto(
        expenses,
        () => api.get('/expense-types', expenseTypeListSchema),
        (target, rows, reload) => target.append(...expenseSection(api, rows, report, reload)),
      ),
    ];
    return () => {
      for (const stop of stops) stop();
    };
  };
}

type Report = (ok: string | null, failure?: unknown) => void;

function documentSection(
  api: ApiClient,
  rows: DocumentTypeView[],
  report: Report,
  reload: () => void,
): Node[] {
  const table = renderTable(
    [
      { header: c.name, cell: (r: DocumentTypeView) => nameField(r) },
      { header: c.hasVat, cell: (r) => flag(r, 'hasVat') },
      { header: c.isRefund, cell: (r) => flag(r, 'isRefund') },
      { header: c.inUse, cell: (r) => (r.inUse ? es.common.yes : es.common.no) },
      {
        header: es.common.actions,
        cell: (r) => {
          const button = saveButton();
          button.addEventListener('click', () => {
            const tr = button.closest('tr');
            const name = tr?.querySelector<HTMLInputElement>('input[type=text]')?.value ?? r.name;
            const checks = tr?.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
            api
              .patch(`/document-types/${r.id}`, documentTypeSchema, {
                name,
                hasVat: checks?.[0]?.checked ?? r.hasVat,
                isRefund: checks?.[1]?.checked ?? r.isRefund,
              })
              .then(
                () => {
                  report(es.admin.saved);
                  reload();
                },
                (failure: unknown) => report(null, failure),
              );
          });
          return button;
        },
      },
    ],
    rows,
    es.admin.empty,
  );
  const name = field('newDocumentType', c.newDocumentType, undefined, 'sm:col-span-2');
  const hasVat = checkbox(c.hasVat, false);
  const isRefund = checkbox(c.isRefund, false);
  const error = errorBox();
  const form = newTypeForm(
    c.newDocumentType,
    [name.row, option(hasVat, c.hasVat), option(isRefund, c.isRefund)],
    error,
    () => {
      const parsed = documentTypeInputSchema.safeParse({
        name: name.input.value,
        hasVat: hasVat.checked,
        isRefund: isRefund.checked,
      });
      if (!parsed.success) {
        showError(error, c.nameRequired);
        return;
      }
      api.post('/document-types', documentTypeSchema, parsed.data).then(
        () => {
          report(es.admin.saved);
          reload();
        },
        (failure: unknown) => showError(error, actionErrorText(failure)),
      );
    },
  );
  return [table, el('p', { class: 'text-xs text-muted', text: c.usedHelp }), form];
}

function nameField(row: DocumentTypeView): Node {
  return textInput(`${c.name} ${row.id}`, row.name);
}

function flag(row: DocumentTypeView, field: 'hasVat' | 'isRefund'): Node {
  const label = field === 'hasVat' ? c.hasVat : c.isRefund;
  return checkbox(`${label} ${row.name}`, row[field], row.inUse);
}

function expenseSection(
  api: ApiClient,
  rows: ExpenseTypeView[],
  report: Report,
  reload: () => void,
): Node[] {
  const table = renderTable(
    [
      { header: c.name, cell: (r: ExpenseTypeView) => textInput(`${c.name} ${r.id}`, r.name) },
      {
        header: c.accountCode,
        cell: (r) => textInput(`${c.accountCode} ${r.name}`, r.accountCode),
      },
      {
        header: c.defaultDescription,
        cell: (r) => textInput(`${c.defaultDescription} ${r.name}`, r.defaultDescription ?? ''),
      },
      { header: c.active, cell: (r) => checkbox(`${c.active} ${r.name}`, r.active) },
      {
        header: es.common.actions,
        cell: (r) => {
          const button = saveButton();
          button.addEventListener('click', () => {
            const tr = button.closest('tr');
            const texts = tr?.querySelectorAll<HTMLInputElement>('input[type=text]');
            api
              .patch(`/expense-types/${r.id}`, expenseTypeSchema, {
                name: texts?.[0]?.value ?? r.name,
                accountCode: texts?.[1]?.value ?? r.accountCode,
                defaultDescription: texts?.[2]?.value ?? '',
                active:
                  tr?.querySelector<HTMLInputElement>('input[type=checkbox]')?.checked ?? r.active,
              })
              .then(
                () => {
                  report(es.admin.saved);
                  reload();
                },
                (failure: unknown) => report(null, failure),
              );
          });
          return button;
        },
      },
    ],
    rows,
    es.admin.empty,
  );
  const name = field('newExpenseName', c.newExpenseType);
  const account = field('newExpenseAccount', c.accountCode, c.accountExample);
  account.input.setAttribute('inputmode', 'numeric');
  const description = field(
    'newExpenseDescription',
    c.defaultDescription,
    c.optional,
    'sm:col-span-2',
  );
  const error = errorBox();
  const form = newTypeForm(
    c.newExpenseType,
    [name.row, account.row, description.row],
    error,
    () => {
      const parsed = expenseTypeInputSchema.safeParse({
        name: name.input.value,
        accountCode: account.input.value,
        defaultDescription: description.input.value || null,
      });
      if (!parsed.success) {
        const at = parsed.error.issues[0]?.path[0];
        showError(
          error,
          at === 'name' ? c.nameRequired : at === 'accountCode' ? c.accountHelp : es.errors.invalid,
        );
        return;
      }
      api.post('/expense-types', expenseTypeSchema, parsed.data).then(
        () => {
          report(es.admin.saved);
          reload();
        },
        (failure: unknown) => showError(error, actionErrorText(failure)),
      );
    },
  );
  return [table, el('p', { class: 'text-xs text-muted', text: c.expenseHelp }), form];
}
