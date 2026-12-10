import { Role } from '@provision/shared';
import { createApiClient } from './api/client';
import type { AuthService } from './auth/auth';
import { renderHeader } from './components/header';
import { skeleton } from './components/skeleton';
import { watchServerWakeUp } from './components/wake';
import { el } from './dom';
import { es } from './i18n/es';
import { createGuards } from './router/guards';
import { createRouter, type Route } from './router/router';
import { createSessionController } from './state/session';
import { adminBudgetsView } from './views/admin/budgets';
import { adminCatalogsView } from './views/admin/catalogs';
import { adminDepartmentsView } from './views/admin/departments';
import { adminIndexView } from './views/admin/index';
import { adminParametersView } from './views/admin/parameters';
import { adminUsersView } from './views/admin/users';
import { homeView } from './views/home/home';
import { loginView } from './views/login';
import { newPasswordView } from './views/new-password';
import { recoverView } from './views/recover';
import { registerView } from './views/register';
import { reportsView } from './views/reports/reports';
import { requestDetailView } from './views/requests/detail';
import { requestFormView } from './views/requests/form';
import { requestListView } from './views/requests/list';
import { settlementDetailView } from './views/settlements/detail';
import { inboxView } from './views/settlements/inbox';
import { settlementListView } from './views/settlements/list';
import {
  forbiddenView,
  inactiveView,
  notFoundView,
  pendingView,
  sessionErrorView,
} from './views/simple-views';

const BUSINESS_ROLES = [Role.General, Role.AreaManager, Role.Control, Role.Treasury, Role.Admin];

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

  const header = el('header', { class: 'border-b bg-surface' });
  const main = el('div', { class: 'min-w-0 flex-1', attrs: { id: 'view' } });
  container.replaceChildren(el('div', { class: 'min-h-screen' }, [header, main]));

  const getMe = () => {
    const state = session.store.get();
    return state.status === 'ready' ? state.me : null;
  };

  const hasRole = (role: Role): boolean => getMe()?.roles.includes(role) ?? false;

  const routes: Route[] = [
    { path: '/login', view: loginView(deps.auth), guards: [guards.guestOnly] },
    { path: '/recuperar', view: recoverView(deps.auth), guards: [guards.guestOnly] },
    // Open to any session: the emailed link signs the person in before they get here.
    { path: '/nueva-clave', view: newPasswordView(deps.auth) },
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
      path: '/solicitudes',
      view: requestListView(api, { inbox: false, canCreate: () => hasRole(Role.General) }),
      guards: [guards.hasRole(...BUSINESS_ROLES)],
    },
    {
      path: '/solicitudes/nueva',
      view: requestFormView(api, 'new'),
      guards: [guards.hasRole(Role.General)],
    },
    {
      path: '/solicitudes/:id/editar',
      view: requestFormView(api, 'edit'),
      guards: [guards.hasRole(Role.General)],
    },
    {
      path: '/solicitudes/:id',
      view: requestDetailView(api),
      guards: [guards.hasRole(...BUSINESS_ROLES)],
    },
    {
      path: '/liquidaciones',
      view: settlementListView(api),
      guards: [
        guards.hasRole(Role.General, Role.AreaManager, Role.Control, Role.Admin),
        guards.withSettlements,
      ],
    },
    {
      path: '/liquidaciones/:id',
      view: settlementDetailView(api),
      guards: [
        guards.hasRole(Role.General, Role.AreaManager, Role.Control, Role.Admin),
        guards.withSettlements,
      ],
    },
    {
      path: '/bandeja',
      view: inboxView(api, () => getMe()?.hasSettlements ?? true),
      guards: [guards.hasRole(Role.AreaManager, Role.Control, Role.Treasury)],
    },
    {
      path: '/consultas',
      view: reportsView(api, () => getMe()?.hasSettlements ?? true),
      guards: [guards.hasRole(...BUSINESS_ROLES)],
    },
    { path: '/admin', view: adminIndexView(api), guards: [guards.hasRole(Role.Admin)] },
    {
      path: '/admin/catalogos',
      view: adminCatalogsView(api),
      guards: [guards.hasRole(Role.Admin)],
    },
    {
      path: '/admin/parametros',
      view: adminParametersView(api),
      guards: [guards.hasRole(Role.Admin)],
    },
    { path: '/admin/usuarios', view: adminUsersView(api), guards: [guards.hasRole(Role.Admin)] },
    {
      path: '/admin/departamentos',
      view: adminDepartmentsView(api),
      guards: [guards.hasRole(Role.Admin)],
    },
    {
      path: '/admin/presupuestos',
      view: adminBudgetsView(api, () => hasRole(Role.Admin)),
      guards: [guards.hasRole(Role.Admin)],
    },
    {
      path: '/',
      view: homeView(api, getMe),
      guards: [
        guards.hasRole(Role.General, Role.AreaManager, Role.Control, Role.Treasury, Role.Admin),
      ],
    },
  ];
  const router = createRouter({
    routes,
    container: main,
    notFound: notFoundView,
    onRender: () => paint(),
  });

  const paint = (): void =>
    renderHeader(header, session.store.get(), {
      routeExists: (path) => router.has(path),
      currentPath: window.location.pathname,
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
  const doFetch = deps.fetchImpl ?? fetch;
  const stopWakeUp = watchServerWakeUp(container, () => doFetch(`${deps.apiBaseUrl}/health`));
  main.append(skeleton());
  await session.init();
  paint();
  router.start();
  return () => {
    stopWakeUp();
    unsubscribe();
    session.dispose();
    router.stop();
    container.replaceChildren();
  };
}
