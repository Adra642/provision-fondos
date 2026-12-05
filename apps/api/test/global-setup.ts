import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { Client } from 'pg';
import {
  adminUrl,
  assertLocalDatabase,
  TEST_DB_NAME,
  testDatabaseUrl,
  withDatabase,
} from './db-urls';

/** Recreates the local test database and applies every migration once per test run. */
export default async function setup(): Promise<void> {
  const base = adminUrl();
  assertLocalDatabase(base);
  const admin = new Client({ connectionString: withDatabase(base, 'postgres') });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${TEST_DB_NAME} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${TEST_DB_NAME}`);
  await admin.end();
  execFileSync('bunx', ['prisma', 'migrate', 'deploy'], {
    cwd: resolve(__dirname, '..'),
    env: { ...process.env, DATABASE_URL: testDatabaseUrl(), ENV_FILE: '.env.none' },
    stdio: 'pipe',
  });
}
