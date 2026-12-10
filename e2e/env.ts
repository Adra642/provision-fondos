/**
 * Environment of the end-to-end run. Every address is local and every value is a test
 * value, on ports of its own, so a run never reaches the services configured in `.env`
 * and never reuses a `bun run dev` that does (decision 0018).
 */
export const FAKE_SUPABASE_PORT = 54380;
export const API_PORT = 3100;
export const WEB_PORT = 5180;

export const FAKE_SUPABASE_URL = `http://localhost:${FAKE_SUPABASE_PORT}`;
export const API_URL = `http://localhost:${API_PORT}`;
export const WEB_URL = `http://localhost:${WEB_PORT}`;

/** Password of the seeded users inside the throwaway database. */
export const PASSWORD = 'E2e-password-1';

const adminUrl =
  process.env.TEST_DATABASE_ADMIN_URL ?? 'postgresql://postgres:postgres@localhost:54329/postgres';

function databaseUrl(): string {
  const url = new URL(adminUrl);
  url.pathname = '/provision_fondos_e2e';
  return url.toString();
}

export const apiEnv = {
  ENV_FILE: '.env.none',
  DATABASE_URL: databaseUrl(),
  TEST_DATABASE_ADMIN_URL: adminUrl,
  SUPABASE_URL: FAKE_SUPABASE_URL,
  SUPABASE_SECRET_KEY: 'e2e-secret-key',
  RECEIPTS_BUCKET: 'justificantes',
  SEED_PASSWORD: PASSWORD,
  WEB_ORIGIN: WEB_URL,
  PORT: String(API_PORT),
};

export const webEnv = {
  VITE_API_URL: API_URL,
  VITE_SUPABASE_URL: FAKE_SUPABASE_URL,
  VITE_SUPABASE_PUBLISHABLE_KEY: 'e2e-publishable-key',
};
