import {
  type AccountingEntryView,
  type SettlementDetail,
  type SettlementLineView,
  settlementDetailSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { confirmAction } from '../../components/confirm';
import { formatMoney } from '../../components/format';
import { icon } from '../../components/icons';
import { actionErrorText } from '../../components/messages';
import { renderTable } from '../../components/table';
import { showToast } from '../../components/toast';
import { buttonClass, setBusy } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';

const t = es.settlements.closing;

const row = (label: string, value: string): HTMLElement =>
  el('div', { class: 'flex gap-2 py-1' }, [
    el('dt', { class: 'w-56 font-medium', text: label }),
    el('dd', { text: value }),
  ]);

/** Active expense documents: the ones that take a budget line. */
function expenseLines(detail: SettlementDetail): SettlementLineView[] {
  return detail.lines.filter((line) => line.status === 0 && !line.isRefund);
}

/**
 * Control de Gestión's closing panel: how the settlement closes, the budget line of each
 * expense and the authorize button. The API repeats every check; the button is only
 * disabled when the difference is already known to be outside the limit.
 */
export function buildAuthorizePanel(
  api: ApiClient,
  detail: SettlementDetail,
  message: HTMLElement,
  reload: () => void,
): HTMLElement {
  const outOfLimit = detail.closing.result === 'OUT_OF_LIMIT';
  const selects = new Map<number, HTMLSelectElement>();

  const assignments = el('div', { class: 'space-y-2' });
  for (const line of expenseLines(detail)) {
    const id = `assign-${line.lineNumber}`;
    const select = el('select', {
      class: 'rounded-lg border px-3 py-1.5',
      attrs: { id },
    });
    select.append(el('option', { text: t.defaultLine, attrs: { value: '' } }));
    for (const option of detail.assignmentLines) {
      select.append(
        el('option', {
          text: `${option.label} (${t.available}: ${formatMoney(option.available)})`,
          attrs: { value: `${option.breakdownId}:${option.lineId}` },
        }),
      );
    }
    selects.set(line.lineNumber, select);
    assignments.append(
      el('div', { class: 'flex flex-wrap items-center gap-2' }, [
        el('label', {
          class: 'w-72 text-sm',
          text: `#${line.lineNumber} · ${line.description ?? line.documentTypeName} · ${formatMoney(line.totalAmount)}`,
          attrs: { for: id },
        }),
        select,
      ]),
    );
  }

  const button = el('button', {
    class: buttonClass(),
    text: t.authorize,
    attrs: { type: 'button' },
  });
  button.prepend(icon('shield'));
  button.disabled = outOfLimit;
  button.addEventListener('click', async () => {
    if (!(await confirmAction(es.confirm.settlement.authorize))) return;
    message.textContent = '';
    const chosen = [...selects].flatMap(([lineNumber, select]) => {
      if (!select.value) return [];
      const [breakdownId, lineId] = select.value.split(':').map(Number);
      return [{ lineNumber, breakdownId, lineId }];
    });
    setBusy(button, true);
    api
      .post(`/settlements/${detail.id}/authorize`, settlementDetailSchema, { assignments: chosen })
      .then(
        () => {
          showToast(es.toast.authorize);
          reload();
        },
        (failure: unknown) => {
          message.textContent = actionErrorText(failure);
          setBusy(button, false);
        },
      );
  });

  const children: Node[] = [
    el('h2', { class: 'text-lg font-medium', text: t.title }),
    el('dl', {}, [
      row(es.settlements.expenses, formatMoney(detail.totals.expenses)),
      row(es.settlements.refunds, formatMoney(detail.totals.refunds)),
      row(es.settlements.requestAmount, formatMoney(detail.totals.requestAmount)),
      row(es.settlements.difference, formatMoney(detail.totals.difference)),
      row(t.limit, formatMoney(detail.closing.limit)),
      row(t.title, t.result[detail.closing.result]),
      ...(detail.closing.result === 'DEDUCTION' || detail.closing.result === 'REIMBURSEMENT'
        ? [row(t.amount, formatMoney(detail.closing.amount))]
        : []),
    ]),
  ];
  if (outOfLimit) {
    children.push(el('p', { class: 'text-danger', text: t.outOfLimitHelp }));
  }
  if (selects.size > 0) {
    children.push(
      el('h3', { class: 'font-medium', text: t.assignTitle }),
      el('p', { class: 'text-xs text-muted', text: t.assignHelp }),
      assignments,
    );
  }
  children.push(button);
  return el('section', { class: 'space-y-3 rounded-xl border bg-surface p-4 shadow-sm' }, children);
}

/** Accounting entries generated when the settlement was authorized. */
export function buildEntriesBlock(entries: AccountingEntryView[]): HTMLElement {
  return el('section', { class: 'space-y-2' }, [
    el('h2', { class: 'text-lg font-medium', text: t.entriesTitle }),
    renderTable(
      [
        { header: t.account, cell: (e: AccountingEntryView) => e.account },
        { header: t.debit, cell: (e) => formatMoney(e.debit) },
        { header: t.credit, cell: (e) => formatMoney(e.credit) },
      ],
      entries,
      es.common.none,
    ),
  ]);
}
