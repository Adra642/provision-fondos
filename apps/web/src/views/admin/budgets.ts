import {
  type BudgetLineRow,
  BudgetStatus,
  budgetListSchema,
  budgetQuerySchema,
  departmentListSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { runAction } from '../../components/action';
import { loadInto } from '../../components/async';
import { errorBox, showError } from '../../components/feedback';
import { field, input, select } from '../../components/form';
import { formatMoney } from '../../components/format';
import { actionErrorText } from '../../components/messages';
import { page, pageTitle } from '../../components/page';
import { type Column, perRow, renderTable } from '../../components/table';
import { button, cellClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';

/** Budget lines by department and year: edit amounts and open or close each breakdown. */
export function adminBudgetsView(api: ApiClient, canEdit: () => boolean): View {
  return (container) => {
    const error = errorBox();
    const year = input(
      { id: 'period', type: 'number', min: '2000', max: '2100' },
      String(new Date().getFullYear()),
      `w-24 ${cellClass}`,
    );
    const department = select(
      es.admin.chooseDepartment,
      [],
      { id: 'budgetDepartment' },
      '',
      cellClass,
    );
    const body = el('div', {}, [el('p', { class: 'text-muted', text: es.admin.budgetHint })]);
    api.get('/departments', departmentListSchema).then(
      (list) =>
        department.append(
          ...list.map((d) => el('option', { text: d.name, attrs: { value: String(d.id) } })),
        ),
      (failure: unknown) => showError(error, actionErrorText(failure)),
    );
    const controls = el('div', { class: 'flex items-end gap-2' }, [
      field(es.admin.period, 'period', year),
      field(es.admin.department, 'budgetDepartment', department),
    ]);
    container.append(
      page('max-w-6xl', [pageTitle(es.admin.budgets, 'wallet'), controls, error, body]),
    );

    let stop: (() => void) | undefined;
    const show = (): void => {
      const query = budgetQuerySchema.safeParse({
        period: year.value,
        departmentId: department.value,
      });
      showError(error, '');
      if (!query.success) {
        showError(error, es.admin.budgetHint);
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
          const editor = { api, error, reload };
          target.append(renderTable(columns(canEdit() ? editor : null), rows, es.admin.empty));
        },
      );
    };
    const load = button(es.admin.load, { variant: 'secondary', size: 'sm', icon: 'search' });
    load.addEventListener('click', show);
    controls.append(load);
    return () => stop?.();
  };
}

interface Editor {
  api: ApiClient;
  error: HTMLElement;
  reload: () => void;
}

/** Without an editor the amounts are only shown. */
function columns(editor: Editor | null): Column<BudgetLineRow>[] {
  const amounts = perRow((row: BudgetLineRow) => {
    const amount = (label: string, value: string) =>
      input(
        {
          inputmode: 'decimal',
          'aria-label': `${label} ${row.departmentName} ${row.lineName}`,
        },
        value,
        `w-28 text-right ${cellClass}`,
      );
    return {
      allocated: amount(es.admin.allocated, row.allocated),
      extension: amount(es.admin.extension, row.extension),
    };
  });
  const amountCell = (row: BudgetLineRow, key: 'allocated' | 'extension'): string | Node =>
    editor ? amounts(row)[key] : formatMoney(row[key]);

  const actions = (row: BudgetLineRow, { api, error, reload }: Editor): HTMLElement => {
    const open = row.periodStatus === BudgetStatus.Active;
    const save = button(es.common.save, { size: 'sm', icon: 'save' });
    const toggle = button(open ? es.admin.close : es.admin.reopen, {
      variant: 'secondary',
      size: 'sm',
      icon: 'ban',
    });
    const key = {
      period: row.period,
      departmentId: row.departmentId,
      breakdownId: row.breakdownId,
    };
    const send = (pressed: HTMLButtonElement, call: () => Promise<unknown>): void =>
      runAction({ call, error, busy: pressed, success: es.admin.saved, done: reload });
    save.addEventListener('click', () =>
      send(save, () =>
        api.send('PUT', '/budgets/lines', {
          ...key,
          lineId: row.lineId,
          allocated: amounts(row).allocated.value.trim(),
          extension: amounts(row).extension.value.trim(),
        }),
      ),
    );
    toggle.addEventListener('click', () =>
      send(toggle, () =>
        api.send('PATCH', '/budgets/status', {
          ...key,
          status: open ? BudgetStatus.Closed : BudgetStatus.Active,
        }),
      ),
    );
    return el('div', { class: 'flex gap-2' }, [save, toggle]);
  };

  return [
    { header: es.admin.breakdown, cell: (r) => r.breakdownName },
    { header: es.admin.line, cell: (r) => r.lineName },
    { header: es.admin.allocated, cell: (r) => amountCell(r, 'allocated') },
    { header: es.admin.extension, cell: (r) => amountCell(r, 'extension') },
    { header: es.admin.used, cell: (r) => formatMoney(r.used) },
    { header: es.admin.availableLabel, cell: (r) => formatMoney(r.available) },
    {
      header: es.admin.periodStatus,
      cell: (r) => (r.periodStatus === BudgetStatus.Active ? es.admin.open : es.admin.closed),
    },
    ...(editor
      ? [{ header: es.common.actions, cell: (r: BudgetLineRow) => actions(r, editor) }]
      : []),
  ];
}
