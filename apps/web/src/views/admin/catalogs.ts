import {
  type DocumentTypeView,
  documentTypeListSchema,
  documentTypeSchema,
  type ExpenseTypeView,
  expenseTypeListSchema,
  expenseTypeSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { loadInto } from '../../components/async';
import { actionErrorText } from '../../components/messages';
import { renderTable } from '../../components/table';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';
import { errorBox, primaryButton } from '../auth-form';

const c = es.catalogs;
const inputClass = 'rounded border border-slate-300 px-2 py-1';

function textInput(label: string, value = ''): HTMLInputElement {
  const input = el('input', { class: inputClass, attrs: { type: 'text', 'aria-label': label } });
  input.value = value;
  return input;
}

function checkbox(label: string, checked: boolean, disabled = false): HTMLInputElement {
  const input = el('input', { attrs: { type: 'checkbox', 'aria-label': label } });
  input.checked = checked;
  input.disabled = disabled;
  return input;
}

function saveButton(text: string = es.common.save): HTMLButtonElement {
  return el('button', {
    class: primaryButton.replace('w-full', 'px-3 py-1'),
    text,
    attrs: { type: 'button' },
  });
}

/** Administration of document types and expense types. Nothing is deleted. */
export function adminCatalogsView(api: ApiClient): View {
  return (container) => {
    const message = el('p', { class: 'text-sm text-green-800', attrs: { role: 'status' } });
    const error = errorBox();
    const documents = el('div');
    const expenses = el('div');
    container.append(
      el('main', { class: 'mx-auto max-w-5xl space-y-6 p-6' }, [
        el('h1', { class: 'text-2xl font-semibold', text: c.title }),
        message,
        error,
        el('h2', { class: 'text-xl font-medium', text: c.documentTypes }),
        documents,
        el('h2', { class: 'text-xl font-medium', text: c.expenseTypes }),
        expenses,
      ]),
    );
    const report = (ok: string | null, failure?: unknown): void => {
      message.textContent = ok ?? '';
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
  const name = textInput(c.newDocumentType);
  const hasVat = checkbox(c.hasVat, false);
  const isRefund = checkbox(c.isRefund, false);
  const add = saveButton(c.add);
  add.addEventListener('click', () => {
    api
      .post('/document-types', documentTypeSchema, {
        name: name.value,
        hasVat: hasVat.checked,
        isRefund: isRefund.checked,
      })
      .then(
        () => {
          report(es.admin.saved);
          reload();
        },
        (failure: unknown) => report(null, failure),
      );
  });
  return [
    table,
    el('p', { class: 'text-xs text-slate-500', text: c.usedHelp }),
    el('div', { class: 'flex flex-wrap items-center gap-2' }, [
      name,
      el('label', { class: 'text-sm' }, [hasVat, ` ${c.hasVat}`]),
      el('label', { class: 'text-sm' }, [isRefund, ` ${c.isRefund}`]),
      add,
    ]),
  ];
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
  const name = textInput(c.newExpenseType);
  const account = textInput(c.accountCode);
  const description = textInput(c.defaultDescription);
  const add = saveButton(c.add);
  add.addEventListener('click', () => {
    api
      .post('/expense-types', expenseTypeSchema, {
        name: name.value,
        accountCode: account.value,
        defaultDescription: description.value || null,
      })
      .then(
        () => {
          report(es.admin.saved);
          reload();
        },
        (failure: unknown) => report(null, failure),
      );
  });
  return [
    table,
    el('div', { class: 'flex flex-wrap items-center gap-2' }, [name, account, description, add]),
  ];
}
