import { el } from '../dom';
import { emptyState } from './page';

export interface Column<T> {
  header: string;
  cell(row: T): string | Node;
}

/** Accessible table built with textContent only. Shows `empty` when there are no rows. */
export function renderTable<T>(columns: Column<T>[], rows: T[], empty: string): HTMLElement {
  if (rows.length === 0) return emptyState(empty);
  const head = el(
    'tr',
    {},
    columns.map((c) =>
      el('th', {
        class: 'px-3 py-2 text-left text-sm font-medium',
        text: c.header,
        attrs: { scope: 'col' },
      }),
    ),
  );
  const body = rows.map((row) =>
    el(
      'tr',
      { class: 'border-t transition-colors hover:bg-subtle' },
      columns.map((c) => el('td', { class: 'px-3 py-2 text-sm' }, [c.cell(row)])),
    ),
  );
  return el('div', { class: 'overflow-x-auto rounded-xl border bg-surface shadow-sm' }, [
    el('table', { class: 'w-full' }, [
      el('thead', { class: 'bg-subtle' }, [head]),
      el('tbody', {}, body),
    ]),
  ]);
}
