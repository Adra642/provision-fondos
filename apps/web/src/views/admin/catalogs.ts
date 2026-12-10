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
import { runAction } from '../../components/action';
import { loadInto } from '../../components/async';
import { errorBox, showError } from '../../components/feedback';
import { checkbox, field, form, input } from '../../components/form';
import { icon } from '../../components/icons';
import { page, pageTitle } from '../../components/page';
import { perRow, renderTable } from '../../components/table';
import { button, cardClass, cellClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';

const c = es.catalogs;
const cellInput = (label: string, value: string): HTMLInputElement =>
  input({ 'aria-label': label }, value, `w-full ${cellClass}`);

const tableCheckbox = (label: string, checked: boolean): HTMLInputElement =>
  checkbox(label, checked, 'size-4 accent-blue-700');

const saveButton = (): HTMLButtonElement =>
  button(es.common.save, { variant: 'secondary', size: 'sm', icon: 'save' });

/** A labelled field of the "new type" forms, with an optional hint under it. */
function newField(id: string, label: string, hint?: string, extra = '') {
  const control = input({ id });
  return { row: field(label, id, control, { hint, class: extra }), input: control };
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
  submit: (pressed: HTMLButtonElement) => void,
): HTMLElement {
  const add = button(c.add, { type: 'submit', icon: 'add' });
  return form(
    `${cardClass} space-y-3`,
    [
      el('h3', { class: 'flex items-center gap-2 font-medium' }, [
        icon('add', 'size-5 shrink-0 text-accent'),
        title,
      ]),
      el('div', { class: 'grid gap-3 sm:grid-cols-2' }, fields),
      error,
      el('div', { class: 'flex justify-end' }, [add]),
    ],
    () => {
      showError(error, '');
      submit(add);
    },
  );
}

/** Administration of document types and expense types. Nothing is deleted. */
export function adminCatalogsView(api: ApiClient): View {
  return (container) => {
    const error = errorBox();
    const documents = el('div', { class: 'space-y-3' });
    const expenses = el('div', { class: 'space-y-3' });
    container.append(
      page('max-w-5xl', [
        pageTitle(c.title, 'tags'),
        error,
        el('h2', { class: 'pt-2 text-xl font-medium', text: c.documentTypes }),
        documents,
        el('h2', { class: 'pt-2 text-xl font-medium', text: c.expenseTypes }),
        expenses,
      ]),
    );
    const stops = [
      loadInto(
        documents,
        () => api.get('/document-types', documentTypeListSchema),
        (target, rows, reload) => target.append(...documentSection(api, rows, error, reload)),
      ),
      loadInto(
        expenses,
        () => api.get('/expense-types', expenseTypeListSchema),
        (target, rows, reload) => target.append(...expenseSection(api, rows, error, reload)),
      ),
    ];
    return () => {
      for (const stop of stops) stop();
    };
  };
}

function documentSection(
  api: ApiClient,
  rows: DocumentTypeView[],
  pageError: HTMLElement,
  reload: () => void,
): Node[] {
  const saved = { success: es.admin.saved, done: reload };
  const controls = perRow((r: DocumentTypeView) => {
    const flag = (label: string, checked: boolean) => {
      const control = tableCheckbox(`${label} ${r.name}`, checked);
      control.disabled = r.inUse;
      return control;
    };
    return {
      name: cellInput(`${c.name} ${r.id}`, r.name),
      hasVat: flag(c.hasVat, r.hasVat),
      isRefund: flag(c.isRefund, r.isRefund),
    };
  });
  const table = renderTable(
    [
      { header: c.name, cell: (r: DocumentTypeView) => controls(r).name },
      { header: c.hasVat, cell: (r) => controls(r).hasVat },
      { header: c.isRefund, cell: (r) => controls(r).isRefund },
      { header: c.inUse, cell: (r) => (r.inUse ? es.common.yes : es.common.no) },
      {
        header: es.common.actions,
        cell: (r) => {
          const save = saveButton();
          save.addEventListener('click', () => {
            const { name, hasVat, isRefund } = controls(r);
            runAction({
              call: () =>
                api.patch(`/document-types/${r.id}`, documentTypeSchema, {
                  name: name.value,
                  hasVat: hasVat.checked,
                  isRefund: isRefund.checked,
                }),
              error: pageError,
              busy: save,
              ...saved,
            });
          });
          return save;
        },
      },
    ],
    rows,
    es.admin.empty,
  );
  const name = newField('newDocumentType', c.newDocumentType, undefined, 'sm:col-span-2');
  const hasVat = tableCheckbox(c.hasVat, false);
  const isRefund = tableCheckbox(c.isRefund, false);
  const error = errorBox();
  const creation = newTypeForm(
    c.newDocumentType,
    [name.row, option(hasVat, c.hasVat), option(isRefund, c.isRefund)],
    error,
    (pressed) => {
      const parsed = documentTypeInputSchema.safeParse({
        name: name.input.value,
        hasVat: hasVat.checked,
        isRefund: isRefund.checked,
      });
      if (!parsed.success) {
        showError(error, c.nameRequired);
        return;
      }
      runAction({
        call: () => api.post('/document-types', documentTypeSchema, parsed.data),
        error,
        busy: pressed,
        ...saved,
      });
    },
  );
  return [table, el('p', { class: 'text-xs text-muted', text: c.usedHelp }), creation];
}

function expenseSection(
  api: ApiClient,
  rows: ExpenseTypeView[],
  pageError: HTMLElement,
  reload: () => void,
): Node[] {
  const saved = { success: es.admin.saved, done: reload };
  const controls = perRow((r: ExpenseTypeView) => ({
    name: cellInput(`${c.name} ${r.id}`, r.name),
    accountCode: cellInput(`${c.accountCode} ${r.name}`, r.accountCode),
    defaultDescription: cellInput(`${c.defaultDescription} ${r.name}`, r.defaultDescription ?? ''),
    active: tableCheckbox(`${c.active} ${r.name}`, r.active),
  }));
  const table = renderTable(
    [
      { header: c.name, cell: (r: ExpenseTypeView) => controls(r).name },
      { header: c.accountCode, cell: (r) => controls(r).accountCode },
      { header: c.defaultDescription, cell: (r) => controls(r).defaultDescription },
      { header: c.active, cell: (r) => controls(r).active },
      {
        header: es.common.actions,
        cell: (r) => {
          const save = saveButton();
          save.addEventListener('click', () => {
            const { name, accountCode, defaultDescription, active } = controls(r);
            runAction({
              call: () =>
                api.patch(`/expense-types/${r.id}`, expenseTypeSchema, {
                  name: name.value,
                  accountCode: accountCode.value,
                  defaultDescription: defaultDescription.value,
                  active: active.checked,
                }),
              error: pageError,
              busy: save,
              ...saved,
            });
          });
          return save;
        },
      },
    ],
    rows,
    es.admin.empty,
  );
  const name = newField('newExpenseName', c.newExpenseType);
  const account = newField('newExpenseAccount', c.accountCode, c.accountExample);
  account.input.setAttribute('inputmode', 'numeric');
  const description = newField(
    'newExpenseDescription',
    c.defaultDescription,
    c.optional,
    'sm:col-span-2',
  );
  const error = errorBox();
  const creation = newTypeForm(
    c.newExpenseType,
    [name.row, account.row, description.row],
    error,
    (pressed) => {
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
      runAction({
        call: () => api.post('/expense-types', expenseTypeSchema, parsed.data),
        error,
        busy: pressed,
        ...saved,
      });
    },
  );
  return [table, el('p', { class: 'text-xs text-muted', text: c.expenseHelp }), creation];
}
