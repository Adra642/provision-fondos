import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { Client } from 'pg';
import {
  adminUrl,
  assertLocalDatabase,
  RESET_DB_NAME,
  TEST_DB_NAME,
  testDatabaseUrl,
  withDatabase,
} from './db-urls';

/** Recreates the local test databases and applies every migration once per test run. */
export default async function setup(): Promise<void> {
  const base = adminUrl();
  assertLocalDatabase(base);
  const admin = new Client({ connectionString: withDatabase(base, 'postgres') });
  await admin.connect();
  const names = [TEST_DB_NAME, RESET_DB_NAME];
  for (const name of names) {
    await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${name}`);
  }
  await admin.end();
  for (const name of names) {
    execFileSync('bunx', ['prisma', 'migrate', 'deploy'], {
      cwd: resolve(__dirname, '..'),
      env: { ...process.env, DATABASE_URL: testDatabaseUrl(name), ENV_FILE: '.env.none' },
      stdio: 'pipe',
    });
  }
}
