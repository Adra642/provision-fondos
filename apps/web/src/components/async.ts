import { ApiRequestError } from '../api/client';
import { el } from '../dom';
import { es } from '../i18n/es';
import type { ViewCleanup } from '../router/router';

/** True when the record does not exist or is outside the person's scope: retrying is useless. */
const isHidden = (failure: unknown): boolean =>
  failure instanceof ApiRequestError && (failure.status === 403 || failure.status === 404);

/**
 * Loads data and renders it into the container, handling the loading and error states
 * with a retry. `render` receives a `reload` function to fetch again after a change.
 * The returned cleanup ignores results that arrive after the view was left.
 */
export function loadInto<T>(
  container: HTMLElement,
  load: () => Promise<T>,
  render: (target: HTMLElement, data: T, reload: () => void) => void,
): ViewCleanup {
  let disposed = false;
  const reload = (): void => {
    container.replaceChildren(
      el('p', { class: 'p-6 text-slate-600', text: es.common.loading, attrs: { role: 'status' } }),
    );
    load().then(
      (data) => {
        if (disposed) return;
        container.replaceChildren();
        render(container, data, reload);
      },
      (failure: unknown) => {
        if (disposed) return;
        if (isHidden(failure)) {
          container.replaceChildren(
            el('p', {
              class: 'p-6 text-red-700',
              text: es.common.notAccessible,
              attrs: { role: 'alert' },
            }),
          );
          return;
        }
        const retry = el('button', {
          class: 'underline',
          text: es.common.retry,
          attrs: { type: 'button' },
        });
        retry.addEventListener('click', reload);
        container.replaceChildren(
          el('div', { class: 'p-6 space-y-2' }, [
            el('p', { class: 'text-red-700', text: es.common.loadError, attrs: { role: 'alert' } }),
            retry,
          ]),
        );
      },
    );
  };
  reload();
  return () => {
    disposed = true;
  };
}
