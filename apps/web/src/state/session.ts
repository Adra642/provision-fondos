import { type MeResponse, meResponseSchema } from '@provision/shared';
import { type ApiClient, ApiRequestError } from '../api/client';
import type { AuthService } from '../auth/auth';
import { createStore, type Store } from '../store/store';

export type SessionErrorCode = 'network' | 'conflict' | 'server';

export type SessionState =
  | { status: 'loading' }
  | { status: 'anonymous' }
  | { status: 'ready'; me: MeResponse }
  | { status: 'error'; code: SessionErrorCode };

export interface SessionController {
  store: Store<SessionState>;
  /** Reads the current session once and starts listening to authentication changes. */
  init(): Promise<void>;
  /** Loads the profile again, for example after a failed attempt. */
  reload(): Promise<void>;
  signOut(): Promise<void>;
  dispose(): void;
}

function toErrorCode(error: unknown): SessionErrorCode {
  if (error instanceof ApiRequestError) {
    if (error.status === 0) return 'network';
    if (error.status === 409) return 'conflict';
  }
  return 'server';
}

/**
 * Keeps the session state in sync with the authentication provider and the API profile.
 * Business rule: roles always come from GET /me, never from the token.
 * A 401 from the API ends the session.
 */
export function createSessionController(auth: AuthService, api: ApiClient): SessionController {
  const store = createStore<SessionState>({ status: 'loading' });
  let generation = 0;
  let unsubscribe: (() => void) | undefined;

  const load = async (): Promise<void> => {
    const current = ++generation;
    store.set({ status: 'loading' });
    try {
      const me = await api.get('/me', meResponseSchema);
      if (current === generation) store.set({ status: 'ready', me });
    } catch (error) {
      if (current !== generation) return;
      if (error instanceof ApiRequestError && error.status === 401) {
        await auth.signOut();
        store.set({ status: 'anonymous' });
      } else {
        store.set({ status: 'error', code: toErrorCode(error) });
      }
    }
  };

  const handleChange = (signedIn: boolean): void => {
    if (!signedIn) {
      generation++;
      store.set({ status: 'anonymous' });
    } else if (store.get().status !== 'ready') {
      void load();
    }
  };

  return {
    store,
    async init() {
      unsubscribe = auth.onChange(handleChange);
      if (await auth.hasSession()) await load();
      else store.set({ status: 'anonymous' });
    },
    reload: load,
    async signOut() {
      await auth.signOut();
      generation++;
      store.set({ status: 'anonymous' });
    },
    dispose() {
      unsubscribe?.();
    },
  };
}
