import { describe, expect, it } from 'vitest';
import { createApiClient } from '../api/client';
import { FakeAuth, fetchReturning, meFixture, settle } from '../test/fakes';
import { createSessionController } from './session';

const build = (auth: FakeAuth, fetchImpl: typeof fetch) =>
  createSessionController(
    auth,
    createApiClient({
      baseUrl: 'http://api.test',
      getToken: () => auth.getAccessToken(),
      fetchImpl,
    }),
  );

describe('session controller', () => {
  it('is anonymous when there is no session', async () => {
    const session = build(new FakeAuth(), fetchReturning(200, meFixture()));
    await session.init();
    expect(session.store.get()).toEqual({ status: 'anonymous' });
  });

  it('loads the profile and roles from the API when there is a session', async () => {
    const auth = new FakeAuth();
    auth.setSession(true);
    const session = build(auth, fetchReturning(200, meFixture({ roles: ['ADMIN'] })));
    await session.init();
    const state = session.store.get();
    expect(state.status === 'ready' && state.me.roles).toEqual(['ADMIN']);
  });

  it('reacts to a sign-in and a sign-out from the provider', async () => {
    const auth = new FakeAuth();
    const session = build(auth, fetchReturning(200, meFixture()));
    await session.init();
    auth.setSession(true);
    await settle();
    expect(session.store.get().status).toBe('ready');
    auth.setSession(false);
    expect(session.store.get().status).toBe('anonymous');
  });

  it('ends the session when the API answers 401', async () => {
    const auth = new FakeAuth();
    auth.setSession(true);
    const session = build(
      auth,
      fetchReturning(401, { statusCode: 401, error: 'UNAUTHORIZED', message: 'x' }),
    );
    await session.init();
    expect(session.store.get()).toEqual({ status: 'anonymous' });
    expect(auth.calls).toContain('signout');
  });

  it('maps a 409 to the conflict error and a network failure to network', async () => {
    const auth = new FakeAuth();
    auth.setSession(true);
    const conflict = build(
      auth,
      fetchReturning(409, { statusCode: 409, error: 'CONFLICT', message: 'x' }),
    );
    await conflict.init();
    expect(conflict.store.get()).toEqual({ status: 'error', code: 'conflict' });
    const offline = build(auth, (async () => {
      throw new TypeError('offline');
    }) as typeof fetch);
    await offline.init();
    expect(offline.store.get()).toEqual({ status: 'error', code: 'network' });
  });

  it('signs out locally and at the provider', async () => {
    const auth = new FakeAuth();
    auth.setSession(true);
    const session = build(auth, fetchReturning(200, meFixture()));
    await session.init();
    await session.signOut();
    expect(auth.calls).toEqual(['signout']);
    expect(session.store.get()).toEqual({ status: 'anonymous' });
  });
});
