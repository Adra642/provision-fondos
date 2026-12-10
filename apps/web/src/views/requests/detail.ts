import { type RequestAction, type RequestDetail, requestDetailSchema } from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { ACTION_ICONS } from '../../components/action-icons';
import { loadInto } from '../../components/async';
import { confirmAction } from '../../components/confirm';
import {
  formatDate,
  formatDateTime,
  formatMoney,
  requestStatusLabel,
} from '../../components/format';
import { icon } from '../../components/icons';
import { actionErrorText } from '../../components/messages';
import { observationCard } from '../../components/observations';
import { requestStatusBadge } from '../../components/status-badge';
import { timeline } from '../../components/timeline';
import { showToast } from '../../components/toast';
import { buttonClass, setBusy } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';
import { errorBox } from '../auth-form';

const row = (label: string, value: string | Node): HTMLElement =>
  el('div', { class: 'flex flex-col py-1 sm:flex-row sm:gap-2' }, [
    el('dt', { class: 'w-56 shrink-0 text-muted', text: label }),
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

  const run = async (
    action: Exclude<RequestAction, 'edit'>,
    pressed: HTMLButtonElement,
  ): Promise<void> => {
    const question = (es.confirm.request as Partial<Record<RequestAction, string>>)[action];
    if (question && !(await confirmAction(question, action === 'reject' || action === 'cancel'))) {
      return;
    }
    for (const button of buttons) button.disabled = true;
    setBusy(pressed, true);
    message.textContent = '';
    api.post(`/requests/${detail.id}/${action}`, requestDetailSchema).then(
      () => {
        showToast(es.toast[action]);
        reload();
      },
      (failure: unknown) => {
        message.textContent = actionErrorText(failure);
        setBusy(pressed, false);
        for (const button of buttons) button.disabled = false;
      },
    );
  };

  for (const action of detail.allowedActions) {
    if (action === 'edit') {
      actionBar.append(
        el(
          'a',
          {
            class: buttonClass({ variant: 'secondary' }),
            attrs: { href: `/solicitudes/${detail.id}/editar` },
          },
          [icon(ACTION_ICONS.edit), es.actions.edit],
        ),
      );
    } else if (action === 'observe') {
      const button = el('button', {
        class: buttonClass({ variant: 'secondary' }),
        text: es.actions.observe,
        attrs: { type: 'button' },
      });
      button.prepend(icon(ACTION_ICONS.observe));
      button.addEventListener('click', () => observeForm?.classList.toggle('hidden'));
      actionBar.append(button);
    } else {
      const destructive = action === 'reject' || action === 'cancel';
      const button = el('button', {
        class: buttonClass({ variant: destructive ? 'danger' : 'primary' }),
        text: es.actions[action],
        attrs: { type: 'button' },
      });
      button.prepend(icon(ACTION_ICONS[action]));
      button.addEventListener('click', () => void run(action, button));
      buttons.push(button);
      actionBar.append(button);
    }
  }

  const history = timeline(
    detail.history.map(
      (h) =>
        `${h.fromStatus === null ? '' : `${requestStatusLabel(h.fromStatus)} → `}${requestStatusLabel(h.toStatus)} · ${h.actor} · ${formatDateTime(h.at)}`,
    ),
  );
  const observations =
    detail.observations.length === 0
      ? el('p', { class: 'text-muted', text: es.requests.noObservations })
      : el(
          'ul',
          { class: 'space-y-2' },
          detail.observations.map((o) => el('li', {}, [observationCard(o)])),
        );

  const facts = el('dl', { class: 'rounded-xl border bg-surface p-4 shadow-sm' }, [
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
    class: 'mt-1 w-full rounded border px-3 py-2',
    attrs: { id: 'observation', rows: '3' },
  });
  const send = el('button', {
    class: buttonClass(),
    text: es.requests.sendObservation,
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
    setBusy(send, true);
    api.post(`/requests/${id}/observe`, requestDetailSchema, { text: text.value }).then(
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
