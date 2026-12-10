import { el } from '../dom';
import { requestStatusLabel, settlementStatusLabel } from './format';
import { type IconName, icon } from './icons';
import type { HistoryEntry } from './timeline';
import { cardClass } from './ui';

export type ProgressTone = 'active' | 'done' | 'warning' | 'danger';

export interface Progress {
  /** Stage names in order; the current one takes the name of the actual status. */
  steps: string[];
  current: number;
  tone: ProgressTone;
}

const REQUEST_PATH = [0, 1, 5, 2];
const SETTLEMENT_PATH = [0, 5, 1, 6, 2];

function progress(
  path: number[],
  label: (status: number) => string,
  status: number,
  current: number,
  tone: ProgressTone,
): Progress {
  const steps = path.map((step) => label(step));
  steps[current] = label(status);
  return { steps, current, tone };
}

/** Observed, rejected and cancelled requests stopped before approval (dominio §2). */
export function requestProgress(status: number): Progress {
  const index = REQUEST_PATH.indexOf(status);
  const tone: ProgressTone =
    status === 2 ? 'done' : index >= 0 ? 'active' : status === 3 ? 'warning' : 'danger';
  return progress(REQUEST_PATH, requestStatusLabel, status, Math.max(index, 0), tone);
}

/**
 * Places a settlement on its normal path (dominio §3). Observed by Control it waits with the
 * manager, otherwise with the requester; a rejection stays where it happened.
 */
export function settlementProgress(
  status: number,
  origin: 'AREA' | 'CONTROL' | null,
  history: HistoryEntry[],
): Progress {
  const at = (step: number): number => SETTLEMENT_PATH.indexOf(step);
  let current = at(status);
  let tone: ProgressTone = status === 2 ? 'done' : 'active';
  if (status === 3) {
    current = at(origin === 'CONTROL' ? 1 : 0);
    tone = 'warning';
  } else if (status === 4) {
    const from = history.filter((entry) => entry.toStatus === 4).at(-1)?.fromStatus;
    current = at(from === 6 ? 6 : 5);
    tone = 'danger';
  }
  return progress(SETTLEMENT_PATH, settlementStatusLabel, status, current, tone);
}

const TONES: Record<ProgressTone, { circle: string; text: string; symbol: IconName }> = {
  active: {
    circle: 'border-accent bg-accent text-on-accent ring-4 ring-blue-500/25',
    text: 'text-accent dark:text-accent-strong',
    symbol: 'clock',
  },
  done: {
    circle: 'border-green-700 bg-green-700 text-white ring-4 ring-green-500/25',
    text: 'text-success',
    symbol: 'check',
  },
  warning: {
    circle: 'border-amber-600 bg-amber-600 text-white ring-4 ring-amber-500/25',
    text: 'text-warning',
    symbol: 'comment',
  },
  danger: {
    circle: 'border-red-700 bg-red-700 text-white ring-4 ring-red-500/25',
    text: 'text-danger',
    symbol: 'close',
  },
};

/** The stages of a process as a horizontal bar, vertical on small screens. */
export function progressBar(name: string, { steps, current, tone }: Progress): HTMLElement {
  const items = steps.map((text, index) => {
    const here = index === current;
    const passed = index < current;
    const circle = here
      ? TONES[tone].circle
      : passed
        ? 'border-accent text-accent dark:text-accent-strong'
        : 'text-muted';
    const mark = here ? icon(TONES[tone].symbol) : passed ? icon('check') : String(index + 1);
    return el(
      'li',
      {
        class: 'flex flex-1 items-center gap-3 sm:flex-col sm:gap-2 sm:text-center',
        attrs: here ? { 'aria-current': 'step' } : {},
      },
      [
        el(
          'span',
          {
            class: `flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold ${circle}`,
            attrs: { 'aria-hidden': 'true' },
          },
          [mark],
        ),
        el('span', {
          class: `text-sm ${here ? `font-semibold ${TONES[tone].text}` : passed ? '' : 'text-muted'}`,
          text,
        }),
      ],
    );
  });
  return el('section', { class: cardClass, attrs: { 'aria-label': name } }, [
    el('p', { class: 'mb-3 text-sm font-medium text-muted', text: name }),
    el('ol', { class: 'flex flex-col gap-3 sm:flex-row sm:items-start' }, items),
  ]);
}
