import { el } from '../dom';
import { es } from '../i18n/es';
import { icon } from './icons';

const SLOW_MS = 2500;

/**
 * The hosted API sleeps when idle and takes a while to answer the first request. This asks
 * for its health at start and, only if that is slow, shows why the person is waiting.
 * Returns a cleanup that removes the notice.
 */
export function watchServerWakeUp(host: HTMLElement, ping: () => Promise<unknown>): () => void {
  const notice = el(
    'p',
    {
      class: 'flex items-center justify-center gap-2 border-b bg-subtle px-4 py-2 text-sm',
      attrs: { 'aria-live': 'polite' },
    },
    [icon('loading', 'size-4 animate-spin'), es.server.waking],
  );
  const timer = setTimeout(() => host.prepend(notice), SLOW_MS);
  const stop = (): void => {
    clearTimeout(timer);
    notice.remove();
  };
  ping().then(stop, stop);
  return stop;
}
