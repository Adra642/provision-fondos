import { Role } from '@provision/shared';
import type { SessionState } from '../state/session';
import type { Guard } from './router';

/** Path where a signed-in person starts, according to their state. */
export function homeFor(state: SessionState): string {
  if (state.status !== 'ready') return '/login';
  if (!state.me.active) return '/inactiva';
  if (state.me.roles.includes(Role.Pending)) return '/pendiente';
  return '/';
}

/**
 * Route guards driven by the session state. They improve navigation only:
 * the API checks role, scope and state on every action.
 */
export function createGuards(getState: () => SessionState) {
  const authenticated: Guard = () => {
    const state = getState();
    if (state.status === 'anonymous') return '/login';
    if (state.status === 'error') return '/error';
    if (state.status !== 'ready') return null;
    const home = homeFor(state);
    return home === '/' ? null : home;
  };

  const guestOnly: Guard = () => {
    const state = getState();
    if (state.status === 'error') return '/error';
    return state.status === 'ready' ? homeFor(state) : null;
  };

  /** For screens that only make sense in one account state ('/pendiente', '/inactiva'). */
  const onlyAt =
    (path: '/pendiente' | '/inactiva'): Guard =>
    () => {
      const state = getState();
      if (state.status === 'anonymous') return '/login';
      if (state.status !== 'ready') return null;
      const home = homeFor(state);
      return home === path ? null : home;
    };

  const hasRole =
    (...roles: Role[]): Guard =>
    (context) => {
      const redirect = authenticated(context);
      if (redirect) return redirect;
      const state = getState();
      if (state.status !== 'ready') return null;
      return roles.some((role) => state.me.roles.includes(role)) ? null : '/sin-acceso';
    };

  /** Goes after `hasRole`: turns away people settlements never concern. */
  const withSettlements: Guard = () => {
    const state = getState();
    return state.status === 'ready' && !state.me.hasSettlements ? '/sin-acceso' : null;
  };

  return {
    withSettlements,
    authenticated,
    guestOnly,
    pendingOnly: onlyAt('/pendiente'),
    inactiveOnly: onlyAt('/inactiva'),
    hasRole,
  };
}
