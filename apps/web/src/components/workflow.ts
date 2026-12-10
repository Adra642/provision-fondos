import type { ZodType } from 'zod';
import type { ApiClient } from '../api/client';
import { el } from '../dom';
import { es } from '../i18n/es';
import { runAction } from './action';
import { ACTION_ICONS } from './action-icons';
import { confirmAction } from './confirm';
import { showError } from './feedback';
import { field, form, textarea } from './form';
import { button, cardClass } from './ui';

interface ActionBar<A extends keyof typeof es.actions> {
  api: ApiClient;
  /** Path of the record, for example `/requests/7`. */
  base: string;
  schema: ZodType<unknown>;
  actions: readonly A[];
  error: HTMLElement;
  /** Actions that ask before running, with their question. */
  confirm: Partial<Record<string, string>>;
  /** A control of its own for the action, null to leave it out, undefined for a button. */
  custom: (action: A) => HTMLElement | null | undefined;
  /** The button stays disabled; the API would refuse the action anyway. */
  blocked?: (action: A) => boolean;
  done: (action: A) => void;
}

/** The buttons of the actions a person may take on a request or settlement. */
export function actionBar<A extends keyof typeof es.actions & keyof typeof es.toast>(
  options: ActionBar<A>,
): HTMLElement {
  const buttons: HTMLButtonElement[] = [];
  const bar = el('div', { class: 'flex flex-wrap gap-2' });
  for (const action of options.actions) {
    const own = options.custom(action);
    if (own !== undefined) {
      if (own) bar.append(own);
      continue;
    }
    const destructive = action === 'reject' || action === 'cancel';
    const control = button(es.actions[action], {
      variant: destructive ? 'danger' : 'primary',
      icon: ACTION_ICONS[action],
    });
    control.addEventListener('click', async () => {
      const question = options.confirm[action];
      if (question && !(await confirmAction(question, destructive))) return;
      runAction({
        call: () => options.api.post(`${options.base}/${action}`, options.schema),
        error: options.error,
        busy: control,
        lock: buttons,
        success: es.toast[action],
        done: () => options.done(action),
      });
    });
    // A blocked button is left out of the locked ones so a failure does not enable it.
    if (options.blocked?.(action)) control.disabled = true;
    else buttons.push(control);
    bar.append(control);
  }
  return bar;
}

interface Observe {
  api: ApiClient;
  base: string;
  schema: ZodType<unknown>;
  texts: { observationText: string; sendObservation: string };
  error: HTMLElement;
  done: () => void;
}

/** The mandatory observation and the button that shows its form. */
export function observation({ api, base, schema, texts, error, done }: Observe) {
  const text = textarea('observation', 3);
  const send = button(texts.sendObservation, { type: 'submit', icon: 'send' });
  const panel = form(
    `hidden space-y-2 ${cardClass}`,
    [field(texts.observationText, 'observation', text), send],
    () => {
      if (!text.value.trim()) {
        showError(error, es.errors.rules.observationRequired);
        return;
      }
      runAction({
        call: () => api.post(`${base}/observe`, schema, { text: text.value }),
        error,
        busy: send,
        success: es.toast.observe,
        done,
      });
    },
  );
  const toggle = button(es.actions.observe, { variant: 'secondary', icon: ACTION_ICONS.observe });
  toggle.addEventListener('click', () => panel.classList.toggle('hidden'));
  return { toggle, panel };
}
