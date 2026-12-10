import {
  type RequestDetail,
  type RequestOptions,
  RequestStatus,
  requestDetailSchema,
  requestInputSchema,
  requestOptionsSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { runAction } from '../../components/action';
import { loadInto } from '../../components/async';
import { errorBox, showError } from '../../components/feedback';
import { field, form, input, select, textarea } from '../../components/form';
import { observationCard } from '../../components/observations';
import { screen } from '../../components/screen';
import { button } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';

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
  current: RequestDetail | null,
  mode: 'new' | 'edit',
  navigate: (path: string) => void,
): HTMLElement {
  const title = input({ id: 'title', maxlength: '150' }, current?.title);
  const description = textarea('description', 4, current?.description);
  const amount = input(
    { id: 'amount', inputmode: 'numeric' },
    current ? String(Number(current.amount)) : '',
  );
  const line = select(
    es.requests.chooseLine,
    options.lines.map((l) => ({ value: `${l.breakdownId}:${l.lineId}`, label: l.label })),
    { id: 'line' },
    current ? `${current.breakdownId}:${current.lineId}` : '',
  );
  const neededDate = input({ id: 'neededDate', type: 'date' }, current?.neededDate);
  const spendDays = input(
    { id: 'spendDays', type: 'number', min: '1', max: String(options.maxSpendDays) },
    current ? String(current.spendDays) : '',
  );
  const reply = textarea('reply', 3);

  const error = errorBox();
  const submit = button(es.requests.submit, { type: 'submit', icon: 'save', block: true });
  const fields: HTMLElement[] = [
    field(es.requests.name, 'title', title),
    field(es.requests.description, 'description', description),
    field(es.requests.amount, 'amount', amount, { hint: es.requests.amountHelp }),
    field(es.requests.line, 'line', line),
    field(es.requests.neededDate, 'neededDate', neededDate),
    field(es.requests.spendDays, 'spendDays', spendDays, {
      hint: `${es.requests.spendDaysHelp}: ${options.maxSpendDays}`,
    }),
  ];
  const observed = current?.status === RequestStatus.Observed;
  const observation = observed ? current.observations.at(-1) : undefined;
  if (observation) {
    fields.unshift(
      el('section', { attrs: { 'aria-label': es.requests.observationToAnswer } }, [
        el('h2', { class: 'text-sm font-medium', text: es.requests.observationToAnswer }),
        observationCard(observation),
      ]),
    );
  }
  if (observed) fields.push(field(es.requests.reply, 'reply', reply));

  const send = (): void => {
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
      showError(error, es.errors.invalid);
      return;
    }
    runAction({
      call: () =>
        current
          ? api.put(`/requests/${current.id}`, requestDetailSchema, parsed.data)
          : api.post('/requests', requestDetailSchema, parsed.data),
      error,
      busy: submit,
      success: es.toast.saved,
      done: (saved) => navigate(`/solicitudes/${saved.id}`),
    });
  };

  return screen(mode === 'new' ? es.requests.newTitle : es.requests.editTitle, [
    form('space-y-4', [...fields, error, submit], send),
  ]);
}
