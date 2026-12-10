import { describe, expect, it } from 'vitest';
import type { SessionState } from '../state/session';
import { meFixture } from '../test/fakes';
import { createGuards, homeFor } from './guards';

const ctx = { path: '/', params: {}, navigate: () => {} };
const guardsFor = (state: SessionState) => createGuards(() => state);
const ready = (overrides = {}): SessionState => ({ status: 'ready', me: meFixture(overrides) });

describe('route guards', () => {
  it('sends anonymous visitors to the login', () => {
    expect(guardsFor({ status: 'anonymous' }).authenticated(ctx)).toBe('/login');
  });

  it('sends a failed profile load to the error screen', () => {
    expect(guardsFor({ status: 'error', code: 'network' }).authenticated(ctx)).toBe('/error');
  });

  it('sends Pending and inactive accounts to their own screens', () => {
    expect(guardsFor(ready({ roles: ['PENDING'], department: null })).authenticated(ctx)).toBe(
      '/pendiente',
    );
    expect(guardsFor(ready({ active: false, roles: [] })).authenticated(ctx)).toBe('/inactiva');
  });

  it('lets a person with a business role through', () => {
    expect(guardsFor(ready()).authenticated(ctx)).toBeNull();
  });

  it('keeps signed-in people away from the login', () => {
    expect(guardsFor(ready()).guestOnly(ctx)).toBe('/');
    expect(guardsFor({ status: 'anonymous' }).guestOnly(ctx)).toBeNull();
    expect(guardsFor({ status: 'error', code: 'server' }).guestOnly(ctx)).toBe('/error');
  });

  it('redirects to "sin acceso" when the role is missing and allows it when held', () => {
    expect(guardsFor(ready()).hasRole('ADMIN')(ctx)).toBe('/sin-acceso');
    expect(guardsFor(ready({ roles: ['ADMIN', 'GENERAL'] })).hasRole('ADMIN')(ctx)).toBeNull();
  });

  it('shows the pending screen only to Pending accounts', () => {
    expect(guardsFor(ready()).pendingOnly(ctx)).toBe('/');
    expect(guardsFor(ready({ roles: ['PENDING'] })).pendingOnly(ctx)).toBeNull();
  });

  it('computes the starting path of each account state', () => {
    expect(homeFor(ready({ roles: ['PENDING'] }))).toBe('/pendiente');
    expect(homeFor(ready())).toBe('/');
    expect(homeFor({ status: 'anonymous' })).toBe('/login');
  });
});
