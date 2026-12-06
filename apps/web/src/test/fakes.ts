import type { MeResponse } from '@provision/shared';
import type { AuthResult, AuthService, OAuthProvider } from '../auth/auth';

/** In-memory AuthService for tests. */
export class FakeAuth implements AuthService {
  signedIn = false;
  token: string | null = null;
  calls: string[] = [];
  nextResult: AuthResult = { ok: true };
  private listeners = new Set<(signedIn: boolean) => void>();

  async getAccessToken() {
    return this.token;
  }
  async hasSession() {
    return this.signedIn;
  }
  async signInWithPassword(email: string, password: string) {
    this.calls.push(`password:${email}:${password}`);
    return this.nextResult;
  }
  async signUp(email: string, password: string) {
    this.calls.push(`signup:${email}:${password}`);
    return this.nextResult;
  }
  async signInWithOAuth(provider: OAuthProvider) {
    this.calls.push(`oauth:${provider}`);
    return this.nextResult;
  }
  async signOut() {
    this.calls.push('signout');
    this.setSession(false);
  }
  onChange(listener: (signedIn: boolean) => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  /** Simulates the provider starting or ending a session. */
  setSession(signedIn: boolean) {
    this.signedIn = signedIn;
    this.token = signedIn ? 'token-123' : null;
    for (const listener of this.listeners) listener(signedIn);
  }
}

export function meFixture(overrides: Partial<MeResponse> = {}): MeResponse {
  return {
    id: 1,
    email: 'usuario@fondos.test',
    fullName: 'Ulises Comercial Perez',
    active: true,
    department: { id: 3, name: 'COMERCIAL' },
    roles: ['GENERAL'],
    ...overrides,
  };
}

/** Fetch replacement that answers GET /me with the given status and body. */
export function fetchReturning(status: number, body: unknown): typeof fetch {
  return (async () =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof fetch;
}

/** Flushes pending promises and timers. */
export const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
