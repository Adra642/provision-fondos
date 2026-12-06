import type { MeResponse } from '@provision/shared';
import { el } from '../dom';
import { es } from '../i18n/es';
import type { View } from '../router/router';
import type { SessionErrorCode, SessionState } from '../state/session';
import { cardClass, linkClass, primaryButton } from './auth-form';

function messageCard(title: string, body: string, extra: Node[] = []): HTMLElement {
  return el('main', { class: cardClass }, [
    el('h1', { class: 'text-2xl font-semibold', text: title }),
    el('p', { text: body }),
    ...extra,
  ]);
}

const homeLink = (): HTMLElement =>
  el('a', { class: linkClass, text: es.common.backHome, attrs: { href: '/' } });

/** Shown to accounts without department until an administrator completes the signup. */
export const pendingView: View = (container) => {
  container.append(messageCard(es.pending.title, es.pending.body));
  return undefined;
};

/** Shown to deactivated accounts. */
export const inactiveView: View = (container) => {
  container.append(messageCard(es.inactive.title, es.inactive.body));
  return undefined;
};

/** Shown when a signed-in person opens a screen their roles do not allow. */
export const forbiddenView: View = (container) => {
  container.append(messageCard(es.forbidden.title, es.forbidden.body, [homeLink()]));
  return undefined;
};

/** Shown for unknown paths. */
export const notFoundView: View = (container) => {
  container.append(messageCard(es.notFound.title, es.notFound.body, [homeLink()]));
  return undefined;
};

/** Shown when the profile could not be loaded; offers a retry. */
export function sessionErrorView(getState: () => SessionState, retry: () => void): View {
  return (container) => {
    const state = getState();
    const code: SessionErrorCode = state.status === 'error' ? state.code : 'server';
    const button = el('button', {
      class: primaryButton,
      text: es.common.retry,
      attrs: { type: 'button' },
    });
    button.addEventListener('click', retry);
    container.append(messageCard(es.sessionError.title, es.sessionError[code], [button]));
    return undefined;
  };
}

/** Landing page: who the person is and which roles they hold. */
export function homeView(getMe: () => MeResponse | null): View {
  return (container) => {
    const me = getMe();
    if (!me) return undefined;
    const roles = el(
      'ul',
      { class: 'list-disc pl-6' },
      me.roles.map((role) => el('li', { text: es.roles[role] })),
    );
    container.append(
      el('main', { class: 'mx-auto max-w-3xl space-y-4 p-6' }, [
        el('h1', {
          class: 'text-2xl font-semibold',
          text: `${es.home.welcome}, ${me.fullName ?? me.email}`,
        }),
        el('p', { text: `${es.home.department}: ${me.department?.name ?? '—'}` }),
        el('h2', { class: 'font-medium', text: es.home.yourRoles }),
        roles,
        el('p', { class: 'text-slate-600', text: es.home.soon }),
      ]),
    );
    return undefined;
  };
}
