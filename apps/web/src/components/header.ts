import { el } from '../dom';
import { es } from '../i18n/es';
import type { SessionState } from '../state/session';
import { icon } from './icons';
import { navItemsFor } from './nav';
import { button } from './ui';

interface HeaderDeps {
  routeExists(path: string): boolean;
  onSignOut(): void;
}

/** Renders the top bar for the current session: title, role-based navigation and sign-out. */
export function renderHeader(header: HTMLElement, state: SessionState, deps: HeaderDeps): void {
  const bar = el('div', { class: 'mx-auto flex max-w-5xl items-center gap-6 px-6 py-3' }, [
    el('span', { class: 'flex items-center gap-2 font-semibold' }, [
      icon('wallet', 'size-5 text-accent'),
      es.app.title,
    ]),
  ]);
  if (state.status === 'ready' && state.me.active) {
    const nav = el('nav', { class: 'flex flex-1 gap-4', attrs: { 'aria-label': 'Principal' } });
    for (const item of navItemsFor(state.me.roles, deps.routeExists)) {
      nav.append(
        el('a', { class: 'text-sm hover:underline', text: item.label, attrs: { href: item.path } }),
      );
    }
    const signOut = button(es.common.signOut, { variant: 'secondary', size: 'sm', icon: 'logout' });
    signOut.addEventListener('click', deps.onSignOut);
    bar.append(nav, el('span', { class: 'text-sm text-muted', text: state.me.email }), signOut);
  }
  header.replaceChildren(bar);
}
