import {
  type BudgetLineRow,
  budgetListSchema,
  budgetQuerySchema,
  departmentListSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { loadInto } from '../../components/async';
import { formatMoney } from '../../components/format';
import { actionErrorText } from '../../components/messages';
import { renderTable } from '../../components/table';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';
import { errorBox } from '../auth-form';

/** Budget lines by department and year: edit amounts and open or close each breakdown. */
export function adminBudgetsView(api: ApiClient, canEdit: () => boolean): View {
  return (container) => {
    const message = el('p', { class: 'text-sm text-green-800', attrs: { role: 'status' } });
    const error = errorBox();
    const year = el('input', {
      class: 'w-24 rounded border px-2 py-1',
      attrs: { id: 'period', type: 'number', min: '2000', max: '2100' },
    });
    year.value = String(new Date().getFullYear());
    const department = el('select', {
      class: 'rounded border px-2 py-1',
      attrs: { id: 'budgetDepartment' },
    });
    department.append(el('option', { text: es.admin.chooseDepartment, attrs: { value: '' } }));
    const body = el('div', {}, [el('p', { class: 'text-slate-600', text: es.admin.budgetHint })]);
    api.get('/departments', departmentListSchema).then(
      (list) =>
        department.append(
          ...list.map((d) => el('option', { text: d.name, attrs: { value: String(d.id) } })),
        ),
      (failure: unknown) => {
        error.textContent = actionErrorText(failure);
      },
    );
    const controls = el('div', { class: 'flex items-end gap-2' }, [
      el('div', {}, [
        el('label', {
          class: 'block text-sm font-medium',
          text: es.admin.period,
          attrs: { for: 'period' },
        }),
        year,
      ]),
      el('div', {}, [
        el('label', {
          class: 'block text-sm font-medium',
          text: es.admin.department,
          attrs: { for: 'budgetDepartment' },
        }),
        department,
      ]),
    ]);
    container.append(
      el('main', { class: 'mx-auto max-w-6xl space-y-4 p-6' }, [
        el('h1', { class: 'text-2xl font-semibold', text: es.admin.budgets }),
        controls,
        message,
        error,
        body,
      ]),
    );

    let stop: (() => void) | undefined;
    const show = (): void => {
      const query = budgetQuerySchema.safeParse({
        period: year.value,
        departmentId: department.value,
      });
      message.textContent = '';
      error.textContent = '';
      if (!query.success) {
        error.textContent = es.admin.budgetHint;
        return;
      }
      stop?.();
      stop = loadInto(
        body,
        () =>
          api.get(
            `/budgets?period=${query.data.period}&departmentId=${query.data.departmentId}`,
            budgetListSchema,
          ),
        (target, rows, reload) => {
          const report = (ok: string | null, failure?: unknown) => {
            message.textContent = ok ?? '';
            error.textContent = failure ? actionErrorText(failure) : '';
          };
          target.append(
            renderTable(
              [
                { header: es.admin.breakdown, cell: (r: BudgetLineRow) => r.breakdownName },
                { header: es.admin.line, cell: (r) => r.lineName },
                { header: es.admin.allocated, cell: (r) => amountCell(r, 'allocated', canEdit()) },
                { header: es.admin.extension, cell: (r) => amountCell(r, 'extension', canEdit()) },
                { header: es.admin.used, cell: (r) => formatMoney(r.used) },
                { header: es.admin.availableLabel, cell: (r) => formatMoney(r.available) },
                {
                  header: es.admin.periodStatus,
                  cell: (r) => (r.periodStatus === 0 ? es.admin.open : es.admin.closed),
                },
                ...(canEdit()
                  ? [
                      {
                        header: es.common.actions,
                        cell: (r: BudgetLineRow) => actions(api, r, report, reload),
                      },
                    ]
                  : []),
              ],
              rows,
              es.admin.empty,
            ),
          );
        },
      );
    };
    const load = el('button', {
      class: 'rounded border px-3 py-1',
      text: es.admin.load,
      attrs: { type: 'button' },
    });
    load.addEventListener('click', show);
    controls.append(load);
    return () => stop?.();
  };
}

function amountCell(
  row: BudgetLineRow,
  field: 'allocated' | 'extension',
  editable: boolean,
): string | Node {
  if (!editable) return formatMoney(row[field]);
  const input = el('input', {
    class: 'w-28 rounded border px-2 py-1 text-right',
    attrs: {
      type: 'text',
      inputmode: 'decimal',
      'aria-label': `${field} ${row.departmentName} ${row.lineName}`,
    },
  });
  input.value = row[field];
  input.dataset.field = field;
  return input;
}

function actions(
  api: ApiClient,
  row: BudgetLineRow,
  report: (ok: string | null, failure?: unknown) => void,
  reload: () => void,
): HTMLElement {
  const save = el('button', {
    class: 'rounded bg-slate-900 px-2 py-1 text-white',
    text: es.common.save,
    attrs: { type: 'button' },
  });
  const toggle = el('button', {
    class: 'ml-2 rounded border px-2 py-1',
    text: row.periodStatus === 0 ? es.admin.close : es.admin.reopen,
    attrs: { type: 'button' },
  });
  save.addEventListener('click', () => {
    const tr = save.closest('tr');
    const value = (field: string) =>
      tr?.querySelector<HTMLInputElement>(`input[data-field=${field}]`)?.value.trim() ?? '0';
    api
      .send('PUT', '/budgets/lines', {
        period: row.period,
        departmentId: row.departmentId,
        breakdownId: row.breakdownId,
        lineId: row.lineId,
        allocated: value('allocated'),
        extension: value('extension'),
      })
      .then(
        () => {
          report(es.admin.saved);
          reload();
        },
        (failure: unknown) => report(null, failure),
      );
  });
  toggle.addEventListener('click', () => {
    api
      .send('PATCH', '/budgets/status', {
        period: row.period,
        departmentId: row.departmentId,
        breakdownId: row.breakdownId,
        status: row.periodStatus === 0 ? 1 : 0,
      })
      .then(
        () => {
          report(es.admin.saved);
          reload();
        },
        (failure: unknown) => report(null, failure),
      );
  });
  return el('div', {}, [save, toggle]);
}
