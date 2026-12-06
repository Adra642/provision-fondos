import { Role } from '@provision/shared';
import { createApiClient } from './api/client';
import type { AuthService } from './auth/auth';
import { renderHeader } from './components/header';
import { el } from './dom';
import { es } from './i18n/es';
import { createGuards } from './router/guards';
import { createRouter, type Route } from './router/router';
import { createSessionController } from './state/session';
import { loginView } from './views/login';
import { registerView } from './views/register';
import {
  forbiddenView,
  homeView,
  inactiveView,
  notFoundView,
  pendingView,
  sessionErrorView,
} from './views/simple-views';

interface AppDeps {
  auth: AuthService;
  apiBaseUrl: string;
  fetchImpl?: typeof fetch;
}

/**
 * Builds the application: session, router, header and views.
 * Returns a cleanup function that stops listeners and clears the container.
 */
export async function startApp(container: HTMLElement, deps: AppDeps): Promise<() => void> {
  const api = createApiClient({
    baseUrl: deps.apiBaseUrl,
    getToken: () => deps.auth.getAccessToken(),
    fetchImpl: deps.fetchImpl,
  });
  const session = createSessionController(deps.auth, api);
  const guards = createGuards(() => session.store.get());

  const header = el('header', { class: 'border-b bg-white' });
  const main = el('div', { attrs: { id: 'view' } });
  container.replaceChildren(header, main);

  const getMe = () => {
    const state = session.store.get();
    return state.status === 'ready' ? state.me : null;
  };

  const routes: Route[] = [
    { path: '/login', view: loginView(deps.auth), guards: [guards.guestOnly] },
    { path: '/registro', view: registerView(deps.auth), guards: [guards.guestOnly] },
    { path: '/pendiente', view: pendingView, guards: [guards.pendingOnly] },
    { path: '/inactiva', view: inactiveView, guards: [guards.inactiveOnly] },
    {
      path: '/error',
      view: sessionErrorView(
        () => session.store.get(),
        () => void session.reload(),
      ),
    },
    { path: '/sin-acceso', view: forbiddenView, guards: [guards.authenticated] },
    {
      path: '/',
      view: homeView(getMe),
      guards: [
        guards.hasRole(Role.General, Role.AreaManager, Role.Control, Role.Treasury, Role.Admin),
      ],
    },
  ];
  const router = createRouter({ routes, container: main, notFound: notFoundView });

  const paint = (): void =>
    renderHeader(header, session.store.get(), {
      routeExists: (path) => router.has(path),
      onSignOut: () => void session.signOut(),
    });

  let previous = session.store.get().status;
  const unsubscribe = session.store.subscribe((state) => {
    paint();
    // Re-render only when the account state changed, not while the profile is loading.
    if (state.status !== 'loading' && state.status !== previous) router.refresh();
    previous = state.status;
  });

  document.title = es.app.title;
  await session.init();
  paint();
  router.start();
  return () => {
    unsubscribe();
    session.dispose();
    router.stop();
    container.replaceChildren();
  };
}
