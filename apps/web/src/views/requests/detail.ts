import { type RequestAction, type RequestDetail, requestDetailSchema } from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { ACTION_ICONS } from '../../components/action-icons';
import { loadInto } from '../../components/async';
import { factCard, factRow } from '../../components/facts';
import { errorBox } from '../../components/feedback';
import { formatDate, formatMoney } from '../../components/format';
import { icon } from '../../components/icons';
import { observationList } from '../../components/observations';
import { page, subtitle, title } from '../../components/page';
import { progressBar, requestProgress } from '../../components/progress';
import { requestStatusBadge } from '../../components/status-badge';
import { timeline } from '../../components/timeline';
import { buttonClass } from '../../components/ui';
import { actionBar, observation } from '../../components/workflow';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';

/** Request detail with its history, observations and the actions the person may take. */
export function requestDetailView(api: ApiClient): View {
  return (container, context) => {
    const id = Number(context.params.id);
    return loadInto(
      container,
      () => api.get(`/requests/${id}`, requestDetailSchema),
      (target, detail, reload) => {
        target.append(renderDetail(api, detail, reload));
      },
    );
  };
}

function renderDetail(api: ApiClient, detail: RequestDetail, reload: () => void): HTMLElement {
  const error = errorBox();
  const base = `/requests/${detail.id}`;
  const observe = detail.allowedActions.includes('observe')
    ? observation({
        api,
        base,
        schema: requestDetailSchema,
        texts: es.requests,
        error,
        done: reload,
      })
    : null;
  const editLink = (): HTMLElement =>
    el(
      'a',
      {
        class: buttonClass({ variant: 'secondary' }),
        attrs: { href: `/solicitudes/${detail.id}/editar` },
      },
      [icon(ACTION_ICONS.edit), es.actions.edit],
    );
  const actions = actionBar<RequestAction>({
    api,
    base,
    schema: requestDetailSchema,
    actions: detail.allowedActions,
    error,
    confirm: es.confirm.request,
    custom: (action) => {
      if (action === 'edit') return editLink();
      return action === 'observe' ? (observe?.toggle ?? null) : undefined;
    },
    done: reload,
  });

  const facts = factCard([
    factRow(es.requests.status, requestStatusBadge(detail.status)),
    factRow(es.requests.requester, detail.requester.name),
    factRow(es.requests.department, detail.department?.name ?? es.common.none),
    factRow(es.requests.amount, formatMoney(detail.amount)),
    factRow(es.requests.line, detail.lineName),
    factRow(es.requests.description, detail.description),
    factRow(es.requests.neededDate, formatDate(detail.neededDate)),
    factRow(es.requests.spendDays, String(detail.spendDays)),
    factRow(es.requests.delivery, formatDate(detail.deliveryDate)),
    factRow(es.requests.maxSpend, formatDate(detail.maxSpendDate)),
    factRow(es.requests.maxSettlement, formatDate(detail.maxSettlementDate)),
  ]);

  return page('max-w-3xl', [
    title(`#${detail.id} · ${detail.title}`),
    progressBar(es.process.request, requestProgress(detail.status)),
    facts,
    actions,
    ...(observe ? [observe.panel] : []),
    error,
    subtitle(es.requests.observations),
    observationList(detail.observations, es.requests.noObservations),
    subtitle(es.requests.history),
    timeline(detail.history, requestStatusBadge),
  ]);
}
