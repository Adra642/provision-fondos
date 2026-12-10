import {
  type RequestOptions,
  requestDetailSchema,
  requestInputSchema,
  requestOptionsSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { loadInto } from '../../components/async';
import { icon } from '../../components/icons';
import { actionErrorText } from '../../components/messages';
import { observationCard } from '../../components/observations';
import { showToast } from '../../components/toast';
import { buttonClass, inputClass, screenClass, setBusy } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';
import { errorBox } from '../auth-form';

function labelled(label: string, id: string, control: HTMLElement, hint?: string): HTMLElement {
  const children: (Node | string)[] = [
    el('label', { class: 'block text-sm font-medium', text: label, attrs: { for: id } }),
    control,
  ];
  if (hint) children.push(el('p', { class: 'text-xs text-muted', text: hint }));
  return el('div', {}, children as Node[]);
}

/**
 * Form to create a request (`/solicitudes/nueva`) or edit one (`/solicitudes/:id/editar`).
 * Input is validated with the shared Zod schema before it is sent.
 */
export function requestFormView(api: ApiClient, mode: 'new' | 'edit'): View {
  return (container, context) => {
    const id = Number(context.params.id);
    const load = async () => {
      const options = await api.get('/requests/options', requestOptionsSchema);
      const current =
        mode === 'edit' ? await api.get(`/requests/${id}`, requestDetailSchema) : null;
      return { options, current };
    };
    return loadInto(container, load, (target, { options, current }) => {
      target.append(buildForm(api, options, current, mode, context.navigate));
    });
  };
}

function buildForm(
  api: ApiClient,
  options: RequestOptions,
  current: import('@provision/shared').RequestDetail | null,
  mode: 'new' | 'edit',
  navigate: (path: string) => void,
): HTMLElement {
  const title = el('input', {
    class: inputClass,
    attrs: { id: 'title', maxlength: '150', type: 'text' },
  });
  const description = el('textarea', {
    class: inputClass,
    attrs: { id: 'description', rows: '4' },
  });
  const amount = el('input', {
    class: inputClass,
    attrs: { id: 'amount', inputmode: 'numeric', type: 'text' },
  });
  const line = el('select', { class: inputClass, attrs: { id: 'line' } }, [
    el('option', { text: es.requests.chooseLine, attrs: { value: '' } }),
    ...options.lines.map((l) =>
      el('option', { text: l.label, attrs: { value: `${l.breakdownId}:${l.lineId}` } }),
    ),
  ]);
  const neededDate = el('input', { class: inputClass, attrs: { id: 'neededDate', type: 'date' } });
  const spendDays = el('input', {
    class: inputClass,
    attrs: { id: 'spendDays', type: 'number', min: '1', max: String(options.maxSpendDays) },
  });
  const reply = el('textarea', { class: inputClass, attrs: { id: 'reply', rows: '3' } });

  if (current) {
    title.value = current.title;
    description.value = current.description;
    amount.value = String(Number(current.amount));
    line.value = `${current.breakdownId}:${current.lineId}`;
    neededDate.value = current.neededDate;
    spendDays.value = String(current.spendDays);
  }

  const error = errorBox();
  const submit = el('button', {
    class: buttonClass({ block: true }),
    text: es.requests.submit,
    attrs: { type: 'submit' },
  });
  submit.prepend(icon('save'));
  const fields: HTMLElement[] = [
    labelled(es.requests.name, 'title', title),
    labelled(es.requests.description, 'description', description),
    labelled(es.requests.amount, 'amount', amount, es.requests.amountHelp),
    labelled(es.requests.line, 'line', line),
    labelled(es.requests.neededDate, 'neededDate', neededDate),
    labelled(
      es.requests.spendDays,
      'spendDays',
      spendDays,
      `${es.requests.spendDaysHelp}: ${options.maxSpendDays}`,
    ),
  ];
  const observed = current?.status === 3;
  const observation = observed ? current.observations.at(-1) : undefined;
  if (observation) {
    fields.unshift(
      el('section', { attrs: { 'aria-label': es.requests.observationToAnswer } }, [
        el('h2', { class: 'text-sm font-medium', text: es.requests.observationToAnswer }),
        observationCard(observation),
      ]),
    );
  }
  if (observed) fields.push(labelled(es.requests.reply, 'reply', reply));

  const form = el('form', { class: 'space-y-4', attrs: { novalidate: '' } }, [
    ...fields,
    error,
    submit,
  ]);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const [breakdownId, lineId] = line.value.split(':').map(Number);
    const parsed = requestInputSchema.safeParse({
      title: title.value,
      description: description.value,
      amount: amount.value.trim(),
      breakdownId,
      lineId,
      neededDate: neededDate.value,
      spendDays: Number(spendDays.value),
      ...(observed && reply.value.trim() ? { reply: reply.value } : {}),
    });
    if (!parsed.success) {
      error.textContent = es.errors.invalid;
      return;
    }
    error.textContent = '';
    setBusy(submit, true);
    const send = current
      ? api.put(`/requests/${current.id}`, requestDetailSchema, parsed.data)
      : api.post('/requests', requestDetailSchema, parsed.data);
    send.then(
      (saved) => {
        showToast(es.toast.saved);
        navigate(`/solicitudes/${saved.id}`);
      },
      (failure: unknown) => {
        error.textContent = actionErrorText(failure);
        setBusy(submit, false);
      },
    );
  });

  return el('main', { class: screenClass }, [
    el('h1', {
      class: 'text-2xl font-semibold',
      text: mode === 'new' ? es.requests.newTitle : es.requests.editTitle,
    }),
    form,
  ]);
}
