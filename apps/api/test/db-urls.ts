/** Local compose database used when TEST_DATABASE_ADMIN_URL is not set. */
const LOCAL_ADMIN_URL = 'postgresql://postgres:postgres@localhost:54329/postgres';

/** Name of the throwaway database used by integration tests. */
export const TEST_DB_NAME = 'provision_fondos_test';

/** Replaces the database name in a PostgreSQL connection string. */
export function withDatabase(connectionString: string, name: string): string {
  const url = new URL(connectionString);
  url.pathname = `/${name}`;
  return url.toString();
}

/** Connection string with admin rights, used to drop and create the test database. */
export function adminUrl(): string {
  return process.env.TEST_DATABASE_ADMIN_URL ?? LOCAL_ADMIN_URL;
}

/**
 * Integration tests drop and recreate a database, so they only run against a local server.
 * Errors: throws when the host is not local.
 */
export function assertLocalDatabase(connectionString: string): void {
  const host = new URL(connectionString).hostname;
  if (!['localhost', '127.0.0.1', '::1', '[::1]'].includes(host)) {
    throw new Error(`Refusing to run integration tests against non-local host ${host}`);
  }
}

/** Connection string of the integration test database. */
export function testDatabaseUrl(): string {
  return withDatabase(adminUrl(), TEST_DB_NAME);
}
