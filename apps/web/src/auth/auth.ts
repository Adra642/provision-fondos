import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/** Result of an authentication action; `error` is a stable code the UI translates. */
export type AuthResult =
  | { ok: true; needsConfirmation?: boolean }
  | { ok: false; error: AuthErrorCode };
export type AuthErrorCode =
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'weak_password'
  | 'already_registered'
  | 'unknown';
export type OAuthProvider = 'google' | 'github';

/** What the app needs from the authentication provider; tests replace it with a fake. */
export interface AuthService {
  getAccessToken(): Promise<string | null>;
  hasSession(): Promise<boolean>;
  signInWithPassword(email: string, password: string): Promise<AuthResult>;
  signUp(email: string, password: string): Promise<AuthResult>;
  signInWithOAuth(provider: OAuthProvider): Promise<AuthResult>;
  signOut(): Promise<void>;
  /** Notifies when the session starts or ends; returns the unsubscribe function. */
  onChange(listener: (signedIn: boolean) => void): () => void;
}

function mapError(message: string, code?: string): AuthErrorCode {
  if (code === 'email_not_confirmed') return 'email_not_confirmed';
  if (code === 'weak_password') return 'weak_password';
  if (code === 'user_already_exists') return 'already_registered';
  if (code === 'invalid_credentials' || /invalid login/i.test(message))
    return 'invalid_credentials';
  return 'unknown';
}

/** Supabase Auth implementation (email and password, Google and GitHub). */
export function createSupabaseAuth(client: SupabaseClient): AuthService {
  return {
    async getAccessToken() {
      const { data } = await client.auth.getSession();
      return data.session?.access_token ?? null;
    },
    async hasSession() {
      const { data } = await client.auth.getSession();
      return data.session !== null;
    },
    async signInWithPassword(email, password) {
      const { error } = await client.auth.signInWithPassword({ email, password });
      return error ? { ok: false, error: mapError(error.message, error.code) } : { ok: true };
    },
    async signUp(email, password) {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) return { ok: false, error: mapError(error.message, error.code) };
      // Supabase hides an existing email by returning a user without identities.
      if (data.user && (data.user.identities?.length ?? 0) === 0) {
        return { ok: false, error: 'already_registered' };
      }
      return { ok: true, needsConfirmation: data.session === null };
    },
    async signInWithOAuth(provider) {
      const { error } = await client.auth.signInWithOAuth({
        provider,
        options: { redirectTo: window.location.origin },
      });
      return error ? { ok: false, error: 'unknown' } : { ok: true };
    },
    async signOut() {
      await client.auth.signOut();
    },
    onChange(listener) {
      const { data } = client.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'INITIAL_SESSION') {
          listener(session !== null);
        }
      });
      return () => data.subscription.unsubscribe();
    },
  };
}

/** Builds the Supabase client from the public Vite variables. Errors: throws when they are missing. */
export function createSupabaseAuthFromEnv(): AuthService {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY');
  return createSupabaseAuth(createClient(url, key));
}
