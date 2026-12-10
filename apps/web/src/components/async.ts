import { ApiRequestError } from '../api/client';
import { el } from '../dom';
import { es } from '../i18n/es';
import type { ViewCleanup } from '../router/router';
import { errorBox, showError } from './feedback';
import { skeleton } from './skeleton';
import { button } from './ui';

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
    container.replaceChildren(skeleton());
    load().then(
      (data) => {
        if (disposed) return;
        container.replaceChildren();
        render(container, data, reload);
      },
      (failure: unknown) => {
        if (disposed) return;
        const error = errorBox();
        const hidden = isHidden(failure);
        showError(error, hidden ? es.common.notAccessible : es.common.loadError);
        const retry = button(es.common.retry, { variant: 'secondary', size: 'sm', icon: 'retry' });
        retry.addEventListener('click', reload);
        container.replaceChildren(
          el('div', { class: 'space-y-2 p-6' }, [error, ...(hidden ? [] : [retry])]),
        );
      },
    );
  };
  reload();
  return () => {
    disposed = true;
  };
}
