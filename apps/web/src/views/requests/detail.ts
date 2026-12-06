import { type RequestAction, type RequestDetail, requestDetailSchema } from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { loadInto } from '../../components/async';
import {
  formatDate,
  formatDateTime,
  formatMoney,
  requestStatusLabel,
} from '../../components/format';
import { actionErrorText } from '../../components/messages';
import { requestStatusBadge } from '../../components/status-badge';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';
import { errorBox, primaryButton, secondaryButton } from '../auth-form';

const row = (label: string, value: string | Node): HTMLElement =>
  el('div', { class: 'flex gap-2 py-1' }, [
    el('dt', { class: 'w-56 font-medium', text: label }),
    el('dd', {}, [value]),
  ]);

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
  const message = errorBox();
  const buttons: HTMLButtonElement[] = [];
  const actionBar = el('div', { class: 'flex flex-wrap gap-2' });
  const observeForm = detail.allowedActions.includes('observe')
    ? buildObserveForm(api, detail.id, message, reload)
    : null;

  const run = (action: RequestAction): void => {
    for (const button of buttons) button.disabled = true;
    message.textContent = '';
    api
      .post(`/requests/${detail.id}/${action}`, requestDetailSchema)
      .then(reload, (failure: unknown) => {
        message.textContent = actionErrorText(failure);
        for (const button of buttons) button.disabled = false;
      });
  };

  for (const action of detail.allowedActions) {
    if (action === 'edit') {
      actionBar.append(
        el('a', {
          class: secondaryButton.replace('w-full', 'inline-block'),
          text: es.actions.edit,
          attrs: { href: `/solicitudes/${detail.id}/editar` },
        }),
      );
    } else if (action === 'observe') {
      const button = el('button', {
        class: secondaryButton.replace('w-full', ''),
        text: es.actions.observe,
        attrs: { type: 'button' },
      });
      button.addEventListener('click', () => observeForm?.classList.toggle('hidden'));
      actionBar.append(button);
    } else {
      const button = el('button', {
        class: primaryButton.replace('w-full', ''),
        text: es.actions[action],
        attrs: { type: 'button' },
      });
      button.addEventListener('click', () => run(action));
      buttons.push(button);
      actionBar.append(button);
    }
  }

  const history = el(
    'ol',
    { class: 'list-decimal pl-6' },
    detail.history.map((h) =>
      el('li', {
        text: `${h.fromStatus === null ? '' : `${requestStatusLabel(h.fromStatus)} → `}${requestStatusLabel(h.toStatus)} · ${h.actor} · ${formatDateTime(h.at)}`,
      }),
    ),
  );
  const observations =
    detail.observations.length === 0
      ? el('p', { class: 'text-slate-600', text: es.requests.noObservations })
      : el(
          'ul',
          { class: 'space-y-2' },
          detail.observations.map((o) => {
            const item = el('li', { class: 'rounded border bg-white p-3' }, [
              el('p', {
                class: 'text-sm text-slate-500',
                text: `${o.author} · ${formatDateTime(o.at)}`,
              }),
              el('p', { text: o.text }),
            ]);
            if (o.reply)
              item.append(
                el('p', {
                  class: 'mt-1 border-l-2 pl-2',
                  text: `${es.requests.answer}: ${o.reply}`,
                }),
              );
            return item;
          }),
        );

  const facts = el('dl', { class: 'rounded bg-white p-4 shadow' }, [
    row(es.requests.status, requestStatusBadge(detail.status)),
    row(es.requests.requester, detail.requester.name),
    row(es.requests.department, detail.department?.name ?? es.common.none),
    row(es.requests.amount, formatMoney(detail.amount)),
    row(es.requests.line, detail.lineName),
    row(es.requests.description, detail.description),
    row(es.requests.neededDate, formatDate(detail.neededDate)),
    row(es.requests.spendDays, String(detail.spendDays)),
    row(es.requests.delivery, formatDate(detail.deliveryDate)),
    row(es.requests.maxSpend, formatDate(detail.maxSpendDate)),
    row(es.requests.maxSettlement, formatDate(detail.maxSettlementDate)),
  ]);

  return el('main', { class: 'mx-auto max-w-3xl space-y-4 p-6' }, [
    el('h1', { class: 'text-2xl font-semibold', text: `#${detail.id} · ${detail.title}` }),
    facts,
    actionBar,
    ...(observeForm ? [observeForm] : []),
    message,
    el('h2', { class: 'text-lg font-medium', text: es.requests.observations }),
    observations,
    el('h2', { class: 'text-lg font-medium', text: es.requests.history }),
    history,
  ]);
}

function buildObserveForm(
  api: ApiClient,
  id: number,
  message: HTMLElement,
  reload: () => void,
): HTMLElement {
  const text = el('textarea', {
    class: 'mt-1 w-full rounded border border-slate-300 px-3 py-2',
    attrs: { id: 'observation', rows: '3' },
  });
  const send = el('button', {
    class: primaryButton.replace('w-full', ''),
    text: es.requests.sendObservation,
    attrs: { type: 'submit' },
  });
  const form = el(
    'form',
    { class: 'hidden space-y-2 rounded bg-white p-4 shadow', attrs: { novalidate: '' } },
    [
      el('label', {
        class: 'block text-sm font-medium',
        text: es.requests.observationText,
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
    send.disabled = true;
    api
      .post(`/requests/${id}/observe`, requestDetailSchema, { text: text.value })
      .then(reload, (failure: unknown) => {
        message.textContent = actionErrorText(failure);
        send.disabled = false;
      });
  });
  return form;
}
