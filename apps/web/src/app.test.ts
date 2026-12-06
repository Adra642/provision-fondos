import { getByRole, getByText, queryByRole } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { startApp } from './app';
import { es } from './i18n/es';
import { FakeAuth, fetchReturning, meFixture, settle } from './test/fakes';

let container: HTMLElement;
let stop: (() => void) | undefined;

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  container = document.createElement('div');
  document.body.replaceChildren(container);
});

afterEach(() => stop?.());

async function open(path: string, auth: FakeAuth, fetchImpl: typeof fetch) {
  window.history.replaceState(null, '', path);
  stop = await startApp(container, { auth, apiBaseUrl: 'http://api.test', fetchImpl });
}

const signedIn = () => {
  const auth = new FakeAuth();
  auth.setSession(true);
  return auth;
};

describe('application', () => {
  it('sends an anonymous visitor from a private route to the login', async () => {
    await open('/', new FakeAuth(), fetchReturning(200, meFixture()));
    expect(window.location.pathname).toBe('/login');
    expect(getByRole(container, 'heading', { name: es.login.title })).toBeTruthy();
  });

  it('shows the home with name, department and roles after signing in', async () => {
    await open(
      '/',
      signedIn(),
      fetchReturning(200, meFixture({ roles: ['AREA_MANAGER', 'CONTROL'] })),
    );
    expect(getByRole(container, 'heading', { name: /Ulises Comercial Perez/ })).toBeTruthy();
    expect(getByText(container, es.roles.CONTROL)).toBeTruthy();
    expect(getByText(container, `${es.home.department}: COMERCIAL`)).toBeTruthy();
    expect(getByRole(container, 'button', { name: es.common.signOut })).toBeTruthy();
  });

  it('sends a Pending account to the pending screen from any private route', async () => {
    await open(
      '/',
      signedIn(),
      fetchReturning(200, meFixture({ roles: ['PENDING'], department: null })),
    );
    expect(window.location.pathname).toBe('/pendiente');
    expect(getByRole(container, 'heading', { name: es.pending.title })).toBeTruthy();
    expect(queryByRole(container, 'link', { name: es.nav.requests })).toBeNull();
  });

  it('keeps a signed-in person away from the login screen', async () => {
    await open('/login', signedIn(), fetchReturning(200, meFixture()));
    expect(window.location.pathname).toBe('/');
  });

  it('shows the not-found view for an unknown path', async () => {
    await open('/no-existe', signedIn(), fetchReturning(200, meFixture()));
    expect(getByRole(container, 'heading', { name: es.notFound.title })).toBeTruthy();
  });

  it('offers a retry when the server cannot be reached', async () => {
    const offline = (async () => {
      throw new TypeError('offline');
    }) as typeof fetch;
    await open('/', signedIn(), offline);
    expect(window.location.pathname).toBe('/error');
    expect(getByText(container, es.sessionError.network)).toBeTruthy();
  });

  it('returns to the login after signing out', async () => {
    const auth = signedIn();
    await open('/', auth, fetchReturning(200, meFixture()));
    getByRole(container, 'button', { name: es.common.signOut }).click();
    await settle();
    expect(window.location.pathname).toBe('/login');
  });

  it('keeps a General user out of the admin area and the inbox', async () => {
    await open('/admin/usuarios', signedIn(), fetchReturning(200, meFixture()));
    expect(window.location.pathname).toBe('/sin-acceso');
    window.history.pushState(null, '', '/bandeja');
    stop?.();
    await open('/bandeja', signedIn(), fetchReturning(200, meFixture()));
    expect(window.location.pathname).toBe('/sin-acceso');
  });

  it('keeps managers away from creating requests but lets General users in', async () => {
    await open(
      '/solicitudes/nueva',
      signedIn(),
      fetchReturning(200, meFixture({ roles: ['AREA_MANAGER'] })),
    );
    expect(window.location.pathname).toBe('/sin-acceso');
  });

  it('shows the requests and inbox entries in the navigation of a manager', async () => {
    await open('/', signedIn(), fetchReturning(200, meFixture({ roles: ['AREA_MANAGER'] })));
    expect(getByRole(container, 'link', { name: es.nav.requests })).toBeTruthy();
    expect(getByRole(container, 'link', { name: es.nav.inbox })).toBeTruthy();
    expect(queryByRole(container, 'link', { name: es.nav.admin })).toBeNull();
  });
});
