import { el } from '../dom';
import { es } from '../i18n/es';
import type { SessionState } from '../state/session';
import { icon } from './icons';
import { navItemsFor } from './nav';
import { themeToggle } from './theme-toggle';
import { button } from './ui';

interface HeaderDeps {
  routeExists(path: string): boolean;
  currentPath: string;
  onSignOut(): void;
}

const brand = (): HTMLElement =>
  el('span', { class: 'flex items-center gap-2 font-semibold' }, [
    icon('wallet', 'size-6 shrink-0'),
    es.app.title,
  ]);

const isCurrent = (current: string, path: string): boolean =>
  path === '/' ? current === '/' : current === path || current.startsWith(`${path}/`);

/**
 * Renders the frame around the screen: a plain top bar for visitors, and for people with
 * access a sidebar with their role's navigation, which folds away on small screens.
 */
export function renderHeader(header: HTMLElement, state: SessionState, deps: HeaderDeps): void {
  const signedIn = state.status === 'ready' && state.me.active;
  // Only the sidebar sits beside the screen; the visitors' bar stays on top of it.
  header.parentElement?.classList.toggle('md:flex', signedIn);
  if (state.status !== 'ready' || !state.me.active) {
    header.className = 'border-b bg-surface px-6 py-3';
    header.classList.add('flex', 'items-center', 'justify-between');
    header.replaceChildren(
      brand(),
      themeToggle('flex items-center gap-2 text-sm font-medium hover:underline'),
    );
    return;
  }
  const { me } = state;
  header.className =
    'bg-nav text-nav-fg md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col';

  const links = navItemsFor(me.roles, deps.routeExists).map((item) => {
    const current = isCurrent(deps.currentPath, item.path);
    return el(
      'a',
      {
        class: `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
          current ? 'bg-accent text-on-accent' : 'hover:bg-white/10 hover:text-white'
        }`,
        attrs: { href: item.path, ...(current ? { 'aria-current': 'page' } : {}) },
      },
      [icon(item.icon, 'size-5 shrink-0'), item.label],
    );
  });

  const signOut = button(es.common.signOut, { variant: 'link', size: 'sm', icon: 'logout' });
  signOut.className = 'mt-3 flex items-center gap-2 text-sm font-medium text-white hover:underline';
  signOut.addEventListener('click', deps.onSignOut);

  const panel = el(
    'div',
    { class: 'hidden flex-1 flex-col justify-between gap-6 px-3 pb-4 md:flex' },
    [
      el('nav', { class: 'space-y-1', attrs: { 'aria-label': 'Principal' } }, links),
      el('div', { class: 'border-t border-white/15 px-3 pt-3' }, [
        el('p', { class: 'truncate text-sm font-semibold text-white', text: me.fullName ?? '' }),
        el('p', { class: 'truncate text-xs', text: me.email }),
        el('p', { class: 'text-xs', text: me.roles.map((role) => es.roles[role]).join(' · ') }),
        themeToggle('mt-3 flex items-center gap-2 text-sm hover:text-white hover:underline'),
        signOut,
      ]),
    ],
  );

  const toggle = el(
    'button',
    {
      class: 'rounded-lg p-2 hover:bg-white/10 md:hidden',
      attrs: { type: 'button', 'aria-label': es.nav.menu, 'aria-expanded': 'false' },
    },
    [icon('menu', 'size-6')],
  );
  toggle.addEventListener('click', () => {
    const closed = panel.classList.toggle('hidden');
    panel.classList.toggle('flex', !closed);
    toggle.setAttribute('aria-expanded', String(!closed));
  });

  header.replaceChildren(
    el('div', { class: 'flex items-center justify-between px-4 py-4 text-white' }, [
      brand(),
      toggle,
    ]),
    panel,
  );
}
