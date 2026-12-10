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
import { runAction } from '../../components/action';
import { loadInto } from '../../components/async';
import { confirmAction } from '../../components/confirm';
import { factCard, factRow } from '../../components/facts';
import { errorBox, showError } from '../../components/feedback';
import { formatDate, formatMoney } from '../../components/format';
import type { IconName } from '../../components/icons';
import { icon } from '../../components/icons';
import { actionErrorText } from '../../components/messages';
import { observationList } from '../../components/observations';
import { page, subtitle, title } from '../../components/page';
import { progressBar, settlementProgress } from '../../components/progress';
import { pill, settlementStatusBadge } from '../../components/status-badge';
import { type Column, renderTable } from '../../components/table';
import { timeline } from '../../components/timeline';
import { linkClass } from '../../components/ui';
import { actionBar, observation } from '../../components/workflow';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';
import { buildAuthorizePanel, buildEntriesBlock } from './authorize-panel';
import { buildLineForm } from './line-form';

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
  const error = errorBox();
  const base = `/settlements/${detail.id}`;
  const canRejectLines = detail.status === 6 && detail.allowedActions.includes('observe');
  const outOfLimit = detail.closing.result === 'OUT_OF_LIMIT';
  const observe = detail.allowedActions.includes('observe')
    ? observation({
        api,
        base,
        schema: settlementDetailSchema,
        texts: es.settlements,
        error,
        done: reload,
      })
    : null;
  const actions = actionBar<SettlementAction>({
    api,
    base,
    schema: settlementDetailSchema,
    actions: detail.allowedActions,
    error,
    confirm: es.confirm.settlement,
    custom: (action) => {
      if (action === 'authorize') return null; // Handled by the closing panel below.
      return action === 'observe' ? (observe?.toggle ?? null) : undefined;
    },
    blocked: (action) => action === 'submit' && outOfLimit,
    // These two hand the settlement back to the requester, out of the manager's reading scope.
    done: (action) =>
      action === 'return' || action === 'revert' ? navigate('/liquidaciones') : reload(),
  });

  const facts = factCard([
    factRow(es.settlements.status, settlementStatusBadge(detail.status)),
    ...(detail.observationOrigin && detail.status === 3
      ? [factRow(es.settlements.origin, es.settlements[`origin${detail.observationOrigin}`])]
      : []),
    factRow(
      es.settlements.request,
      el('a', {
        class: linkClass,
        text: `#${detail.requestId} · ${detail.requestTitle}`,
        attrs: { href: `/solicitudes/${detail.requestId}` },
      }),
    ),
    factRow(es.settlements.requester, detail.requester.name),
    factRow(es.settlements.department, detail.department?.name ?? es.common.none),
    factRow(es.settlements.requestAmount, formatMoney(detail.requestAmount)),
    factRow(es.settlements.maxSpend, formatDate(detail.maxSpendDate)),
    factRow(es.settlements.maxSettlement, formatDate(detail.maxSettlementDate)),
  ]);

  const overdue = detail.overdue
    ? [
        el('p', {
          class: 'rounded-lg bg-red-500/10 p-3 text-danger',
          text: es.settlements.overdueNotice,
          attrs: { role: 'status' },
        }),
      ]
    : [];

  const sections: Node[] = [
    title(`${es.settlements.title} #${detail.id}`),
    ...overdue,
    progressBar(
      es.process.settlement,
      settlementProgress(detail.status, detail.observationOrigin, detail.history),
    ),
    facts,
    actions,
    ...(detail.allowedActions.includes('submit') && outOfLimit
      ? [
          el('p', {
            class: 'text-sm text-warning',
            text: `${es.settlements.submitBlocked} ±${formatMoney(detail.closing.limit)}.`,
          }),
        ]
      : []),
    ...(observe ? [observe.panel] : []),
    ...(detail.allowedActions.includes('authorize')
      ? [buildAuthorizePanel(api, detail, error, reload)]
      : []),
    error,
    subtitle(es.settlements.documents),
    renderTable(
      lineColumns(api, detail, canRejectLines, { error, reload }),
      detail.lines,
      es.settlements.noDocuments,
    ),
    totalsBlock(detail),
    ...(detail.entries.length > 0 ? [buildEntriesBlock(detail.entries)] : []),
  ];
  if (detail.canEditLines && options) {
    sections.push(buildLineForm(api, detail.id, options, reload));
  }
  sections.push(
    subtitle(es.settlements.observations),
    observationList(detail.observations, es.settlements.noObservations),
    subtitle(es.settlements.history),
    timeline(detail.history, settlementStatusBadge),
  );
  return page('max-w-5xl', sections);
}

interface LineContext {
  error: HTMLElement;
  reload(): void;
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
    const t = es.settlements.line;
    cell.append(pill(t.outsideWindow, 'bg-amber-500/15 text-warning', t.outsideWindowHelp));
  }
  return cell;
}

function smallButton(
  text: string,
  symbol: IconName,
  onClick: (pressed: HTMLButtonElement) => void,
): HTMLButtonElement {
  const button = el('button', { class: `${linkClass} inline-flex items-center gap-1` }, [
    icon(symbol),
    text,
  ]);
  button.type = 'button';
  button.addEventListener('click', () => onClick(button));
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
        showError(context.error, '');
        api.get(`${base}/${line.lineNumber}/receipt`, receiptLinkSchema).then(
          (link) => window.open(link.url, '_blank', 'noopener,noreferrer'),
          (failure: unknown) => showError(context.error, actionErrorText(failure)),
        );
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
    class:
      'max-w-64 text-xs file:mr-2 file:cursor-pointer file:rounded-lg file:border file:bg-surface file:px-3 file:py-1 file:font-medium file:text-fg hover:file:bg-subtle',
    attrs: {
      type: 'file',
      accept: RECEIPT_MIME_TYPES.join(','),
      'aria-label': `${label} ${line.lineNumber}`,
    },
  });
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    if (!file) return;
    showError(context.error, '');
    if (
      file.size > RECEIPT_MAX_BYTES ||
      !(RECEIPT_MIME_TYPES as readonly string[]).includes(file.type)
    ) {
      showError(context.error, es.settlements.line.fileInvalid);
      input.value = '';
      return;
    }
    runAction({
      call: () => api.upload(`${base}/${line.lineNumber}/receipt`, settlementDetailSchema, file),
      error: context.error,
      lock: [input],
      success: es.toast.receiptUploaded,
      done: context.reload,
    });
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
      smallButton(es.settlements.line.remove, 'trash', async (pressed) => {
        if (!(await confirmAction(es.confirm.settlement.removeLine, true))) return;
        runAction({
          call: () => api.delete(`${base}/${line.lineNumber}`, settlementDetailSchema),
          error: context.error,
          busy: pressed,
          success: es.toast.lineRemoved,
          done: context.reload,
        });
      }),
    );
  }
  if (canReject) {
    cell.append(
      smallButton(es.settlements.line.reject, 'close', async (pressed) => {
        if (!(await confirmAction(es.confirm.settlement.rejectLine, true))) return;
        runAction({
          call: () => api.post(`${base}/${line.lineNumber}/reject`, settlementDetailSchema),
          error: context.error,
          busy: pressed,
          success: es.toast.lineRejected,
          done: context.reload,
        });
      }),
    );
  }
  return cell;
}

function totalsBlock(detail: SettlementDetail): HTMLElement {
  return factCard([
    el('h2', { class: 'pb-1 text-lg font-medium', text: es.settlements.totalsTitle }),
    factRow(es.settlements.expenses, formatMoney(detail.totals.expenses)),
    factRow(es.settlements.refunds, formatMoney(detail.totals.refunds)),
    factRow(es.settlements.requestAmount, formatMoney(detail.totals.requestAmount)),
    factRow(es.settlements.difference, formatMoney(detail.totals.difference)),
    el('p', { class: 'pt-1 text-xs text-muted', text: es.settlements.differenceHelp }),
  ]);
}
