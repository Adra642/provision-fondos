import {
  RECEIPT_MAX_BYTES,
  RECEIPT_MIME_TYPES,
  receiptLinkSchema,
  type SettlementAction,
  type SettlementDetail,
  type SettlementLineView,
  type SettlementOptions,
  settlementDetailSchema,
  settlementOptionsSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { ACTION_ICONS } from '../../components/action-icons';
import { loadInto } from '../../components/async';
import { confirmAction } from '../../components/confirm';
import {
  formatDate,
  formatDateTime,
  formatMoney,
  settlementStatusLabel,
} from '../../components/format';
import type { IconName } from '../../components/icons';
import { icon } from '../../components/icons';
import { actionErrorText } from '../../components/messages';
import { settlementStatusBadge } from '../../components/status-badge';
import { type Column, renderTable } from '../../components/table';
import { timeline } from '../../components/timeline';
import { showToast } from '../../components/toast';
import { buttonClass, linkClass, setBusy } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';
import { errorBox } from '../auth-form';
import { buildAuthorizePanel, buildEntriesBlock } from './authorize-panel';
import { buildLineForm } from './line-form';

const row = (label: string, value: string | Node): HTMLElement =>
  el('div', { class: 'flex flex-col py-1 sm:flex-row sm:gap-2' }, [
    el('dt', { class: 'w-56 shrink-0 text-muted', text: label }),
    el('dd', {}, [value]),
  ]);

/** Settlement detail: documents, receipts, provisional totals and the actions allowed. */
export function settlementDetailView(api: ApiClient): View {
  return (container, context) => {
    const id = Number(context.params.id);
    const load = async () => {
      const detail = await api.get(`/settlements/${id}`, settlementDetailSchema);
      const options = detail.canEditLines
        ? await api.get('/settlements/options', settlementOptionsSchema)
        : null;
      return { detail, options };
    };
    return loadInto(container, load, (target, data, reload) => {
      target.append(renderDetail(api, data.detail, data.options, reload, context.navigate));
    });
  };
}

function renderDetail(
  api: ApiClient,
  detail: SettlementDetail,
  options: SettlementOptions | null,
  reload: () => void,
  navigate: (path: string) => void,
): HTMLElement {
  const message = errorBox();
  const fail = (failure: unknown): void => {
    message.textContent = actionErrorText(failure);
  };
  const canRejectLines =
    detail.status === 6 && (detail.allowedActions as string[]).includes('observe');

  const actionBar = el('div', { class: 'flex flex-wrap gap-2' });
  const observeForm = detail.allowedActions.includes('observe')
    ? buildObserveForm(api, detail.id, message, reload)
    : null;
  const buttons: HTMLButtonElement[] = [];
  const run = async (
    action: Exclude<SettlementAction, 'authorize' | 'observe'>,
    pressed: HTMLButtonElement,
  ): Promise<void> => {
    if (action === 'reject' && !(await confirmAction(es.confirm.settlement.reject, true))) return;
    for (const button of buttons) button.disabled = true;
    setBusy(pressed, true);
    message.textContent = '';
    // These two hand the settlement back to the requester, out of the manager's reading scope.
    const done =
      action === 'return' || action === 'revert' ? () => navigate('/liquidaciones') : reload;
    api.post(`/settlements/${detail.id}/${action}`, settlementDetailSchema).then(
      () => {
        showToast(es.toast[action]);
        done();
      },
      (failure: unknown) => {
        fail(failure);
        setBusy(pressed, false);
        for (const button of buttons) button.disabled = false;
      },
    );
  };
  for (const action of detail.allowedActions) {
    if (action === 'authorize') continue; // Handled by the closing panel below.
    if (action === 'observe') {
      const button = el('button', {
        class: buttonClass({ variant: 'secondary' }),
        text: es.actions.observe,
        attrs: { type: 'button' },
      });
      button.prepend(icon(ACTION_ICONS.observe));
      button.addEventListener('click', () => observeForm?.classList.toggle('hidden'));
      actionBar.append(button);
      continue;
    }
    const button = el('button', {
      class: buttonClass({ variant: action === 'reject' ? 'danger' : 'primary' }),
      text: es.actions[action],
      attrs: { type: 'button' },
    });
    button.prepend(icon(ACTION_ICONS[action]));
    button.addEventListener('click', () => void run(action, button));
    // The API refuses it too; a blocked button is left out of `buttons` so it stays disabled.
    if (action === 'submit' && detail.closing.result === 'OUT_OF_LIMIT') button.disabled = true;
    else buttons.push(button);
    actionBar.append(button);
  }

  const facts = el('dl', { class: 'rounded-xl border bg-surface p-4 shadow-sm' }, [
    row(es.settlements.status, settlementStatusBadge(detail.status)),
    ...(detail.observationOrigin && detail.status === 3
      ? [row(es.settlements.origin, es.settlements[`origin${detail.observationOrigin}`])]
      : []),
    row(
      es.settlements.request,
      el('a', {
        class: linkClass,
        text: `#${detail.requestId} · ${detail.requestTitle}`,
        attrs: { href: `/solicitudes/${detail.requestId}` },
      }),
    ),
    row(es.settlements.requester, detail.requester.name),
    row(es.settlements.department, detail.department?.name ?? es.common.none),
    row(es.settlements.requestAmount, formatMoney(detail.requestAmount)),
    row(es.settlements.maxSpend, formatDate(detail.maxSpendDate)),
    row(es.settlements.maxSettlement, formatDate(detail.maxSettlementDate)),
  ]);

  const overdue = detail.overdue
    ? [
        el('p', {
          class: 'rounded bg-red-500/10 p-3 text-danger',
          text: es.settlements.overdueNotice,
          attrs: { role: 'status' },
        }),
      ]
    : [];

  const reloadWith = (): void => reload();
  const sections: Node[] = [
    el('h1', { class: 'text-2xl font-semibold', text: `${es.settlements.title} #${detail.id}` }),
    ...overdue,
    facts,
    actionBar,
    ...(detail.allowedActions.includes('submit') && detail.closing.result === 'OUT_OF_LIMIT'
      ? [
          el('p', {
            class: 'text-sm text-warning',
            text: `${es.settlements.submitBlocked} ±${formatMoney(detail.closing.limit)}.`,
          }),
        ]
      : []),
    ...(observeForm ? [observeForm] : []),
    ...(detail.allowedActions.includes('authorize')
      ? [buildAuthorizePanel(api, detail, message, reload)]
      : []),
    message,
    el('h2', { class: 'text-lg font-medium', text: es.settlements.documents }),
    renderTable(
      lineColumns(api, detail, canRejectLines, { fail, reload: reloadWith, message }),
      detail.lines,
      es.settlements.noDocuments,
    ),
    totalsBlock(detail),
    ...(detail.entries.length > 0 ? [buildEntriesBlock(detail.entries)] : []),
  ];
  if (detail.canEditLines && options) {
    sections.push(buildLineForm(api, detail.id, options, reloadWith));
  }
  sections.push(
    el('h2', { class: 'text-lg font-medium', text: es.settlements.observations }),
    observationsBlock(detail),
    el('h2', { class: 'text-lg font-medium', text: es.settlements.history }),
    timeline(
      detail.history.map(
        (h) =>
          `${h.fromStatus === null ? '' : `${settlementStatusLabel(h.fromStatus)} → `}${settlementStatusLabel(h.toStatus)} · ${h.actor} · ${formatDateTime(h.at)}`,
      ),
    ),
  );
  return el('main', { class: 'mx-auto max-w-5xl space-y-4 p-6' }, sections);
}

interface LineContext {
  fail(failure: unknown): void;
  reload(): void;
  message: HTMLElement;
}

function lineColumns(
  api: ApiClient,
  detail: SettlementDetail,
  canRejectLines: boolean,
  context: LineContext,
): Column<SettlementLineView>[] {
  const t = es.settlements.line;
  const base = `/settlements/${detail.id}/lines`;
  const columns: Column<SettlementLineView>[] = [
    { header: t.number, cell: (l) => String(l.lineNumber) },
    { header: t.type, cell: (l) => l.documentTypeName },
    { header: t.documentNumber, cell: (l) => l.documentNumber },
    { header: t.date, cell: (l) => dateCell(l) },
    { header: t.total, cell: (l) => formatMoney(l.totalAmount) },
    { header: t.vat, cell: (l) => formatMoney(l.vatAmount) },
    { header: t.expenseType, cell: (l) => l.expenseTypeName ?? es.common.none },
    { header: t.description, cell: (l) => l.description ?? es.common.none },
    { header: t.status, cell: (l) => (l.status === 0 ? t.active : t.rejected) },
    ...(detail.lines.some((l) => l.budget)
      ? [
          {
            header: es.settlements.closing.budget,
            cell: (l: SettlementLineView) => l.budget?.label ?? es.common.none,
          },
        ]
      : []),
    { header: t.receipt, cell: (l) => receiptCell(api, base, l, detail.canEditLines, context) },
  ];
  if (detail.canEditLines || canRejectLines) {
    columns.push({
      header: es.common.actions,
      cell: (l) => lineActions(api, base, l, detail.canEditLines, canRejectLines, context),
    });
  }
  return columns;
}

function dateCell(line: SettlementLineView): Node {
  const cell = el('span', { class: 'flex flex-wrap items-center gap-1' }, [
    formatDate(line.documentDate),
  ]);
  if (line.outsideWindow) {
    cell.append(
      el('span', {
        class: 'rounded bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-warning',
        text: es.settlements.line.outsideWindow,
        attrs: { title: es.settlements.line.outsideWindowHelp },
      }),
    );
  }
  return cell;
}

function smallButton(text: string, symbol: IconName, onClick: () => void): HTMLButtonElement {
  const button = el('button', { class: `${linkClass} inline-flex items-center gap-1` }, [
    icon(symbol),
    text,
  ]);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
}

function receiptCell(
  api: ApiClient,
  base: string,
  line: SettlementLineView,
  editable: boolean,
  context: LineContext,
): Node {
  const cell = el('span', { class: 'flex flex-wrap items-center gap-2' });
  if (line.hasReceipt) {
    cell.append(
      smallButton(es.settlements.line.viewReceipt, 'attach', () => {
        context.message.textContent = '';
        api
          .get(`${base}/${line.lineNumber}/receipt`, receiptLinkSchema)
          .then((link) => window.open(link.url, '_blank', 'noopener,noreferrer'), context.fail);
      }),
    );
  } else {
    cell.append(el('span', { class: 'text-muted', text: es.settlements.line.noReceipt }));
  }
  if (editable && line.status === 0) {
    cell.append(fileInput(api, base, line, context));
  }
  return cell;
}

function fileInput(
  api: ApiClient,
  base: string,
  line: SettlementLineView,
  context: LineContext,
): HTMLElement {
  const label = line.hasReceipt ? es.settlements.line.replace : es.settlements.line.attach;
  const input = el('input', {
    class: 'max-w-48 text-xs',
    attrs: {
      type: 'file',
      accept: RECEIPT_MIME_TYPES.join(','),
      'aria-label': `${label} ${line.lineNumber}`,
    },
  });
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    if (!file) return;
    context.message.textContent = '';
    if (
      file.size > RECEIPT_MAX_BYTES ||
      !(RECEIPT_MIME_TYPES as readonly string[]).includes(file.type)
    ) {
      context.message.textContent = es.settlements.line.fileInvalid;
      input.value = '';
      return;
    }
    api.upload(`${base}/${line.lineNumber}/receipt`, settlementDetailSchema, file).then(() => {
      showToast(es.toast.receiptUploaded);
      context.reload();
    }, context.fail);
  });
  return input;
}

function lineActions(
  api: ApiClient,
  base: string,
  line: SettlementLineView,
  editable: boolean,
  canReject: boolean,
  context: LineContext,
): Node {
  const cell = el('span', { class: 'flex gap-2' });
  if (line.status !== 0) return cell;
  if (editable) {
    cell.append(
      smallButton(es.settlements.line.remove, 'trash', async () => {
        if (!(await confirmAction(es.confirm.settlement.removeLine, true))) return;
        context.message.textContent = '';
        api.delete(`${base}/${line.lineNumber}`, settlementDetailSchema).then(() => {
          showToast(es.toast.lineRemoved);
          context.reload();
        }, context.fail);
      }),
    );
  }
  if (canReject) {
    cell.append(
      smallButton(es.settlements.line.reject, 'close', async () => {
        if (!(await confirmAction(es.confirm.settlement.rejectLine, true))) return;
        context.message.textContent = '';
        api.post(`${base}/${line.lineNumber}/reject`, settlementDetailSchema).then(() => {
          showToast(es.toast.lineRejected);
          context.reload();
        }, context.fail);
      }),
    );
  }
  return cell;
}

function totalsBlock(detail: SettlementDetail): HTMLElement {
  return el('dl', { class: 'rounded-xl border bg-surface p-4 shadow-sm' }, [
    el('h2', { class: 'pb-1 text-lg font-medium', text: es.settlements.totalsTitle }),
    row(es.settlements.expenses, formatMoney(detail.totals.expenses)),
    row(es.settlements.refunds, formatMoney(detail.totals.refunds)),
    row(es.settlements.requestAmount, formatMoney(detail.totals.requestAmount)),
    row(es.settlements.difference, formatMoney(detail.totals.difference)),
    el('p', { class: 'pt-1 text-xs text-muted', text: es.settlements.differenceHelp }),
  ]);
}

function observationsBlock(detail: SettlementDetail): HTMLElement {
  if (detail.observations.length === 0) {
    return el('p', { class: 'text-muted', text: es.settlements.noObservations });
  }
  return el(
    'ul',
    { class: 'space-y-2' },
    detail.observations.map((o) =>
      el('li', { class: 'rounded border bg-surface p-3' }, [
        el('p', { class: 'text-sm text-muted', text: `${o.author} · ${formatDateTime(o.at)}` }),
        el('p', { text: o.text }),
      ]),
    ),
  );
}

function buildObserveForm(
  api: ApiClient,
  id: number,
  message: HTMLElement,
  reload: () => void,
): HTMLElement {
  const text = el('textarea', {
    class: 'mt-1 w-full rounded border px-3 py-2',
    attrs: { id: 'observation', rows: '3' },
  });
  const send = el('button', {
    class: buttonClass(),
    text: es.settlements.sendObservation,
    attrs: { type: 'submit' },
  });
  send.prepend(icon('send'));
  const form = el(
    'form',
    {
      class: 'hidden space-y-2 rounded-xl border bg-surface p-4 shadow-sm',
      attrs: { novalidate: '' },
    },
    [
      el('label', {
        class: 'block text-sm font-medium',
        text: es.settlements.observationText,
        attrs: { for: 'observation' },
      }),
      text,
      send,
    ],
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!text.value.trim()) {
      message.textContent = es.errors.rules.observationRequired;
      return;
    }
    setBusy(send, true);
    api.post(`/settlements/${id}/observe`, settlementDetailSchema, { text: text.value }).then(
      () => {
        showToast(es.toast.observe);
        reload();
      },
      (failure: unknown) => {
        message.textContent = actionErrorText(failure);
        setBusy(send, false);
      },
    );
  });
  return form;
}
