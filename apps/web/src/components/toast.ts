import { el } from '../dom';
import { icon } from './icons';

const VISIBLE_MS = 4000;

/** The region outlives navigation, so a message stays visible after changing screen. */
function region(): HTMLElement {
  const existing = document.getElementById('toasts');
  if (existing) return existing;
  const created = el('div', {
    class: 'pointer-events-none fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2',
    attrs: { id: 'toasts', 'aria-live': 'polite' },
  });
  document.body.append(created);
  return created;
}

/** Briefly confirms that an action worked. Errors stay inline, next to what failed. */
export function showToast(text: string): void {
  const toast = el(
    'p',
    {
      class:
        'toast flex items-center gap-2 rounded-lg border bg-surface px-4 py-3 text-sm shadow-lg',
    },
    [icon('success', 'size-5 shrink-0 text-success'), text],
  );
  region().append(toast);
  setTimeout(() => toast.remove(), VISIBLE_MS);
}
