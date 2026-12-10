/**
 * Recreates the database of the end-to-end tests, applies the migrations and runs the real
 * seed. Playwright starts it before the API, with the environment of `e2e/env.ts`.
 */
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { Client } from 'pg';
import { assertLocalDatabase, withDatabase } from './db-urls';

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL ?? '';
  assertLocalDatabase(databaseUrl);
  const name = new URL(databaseUrl).pathname.slice(1);
  if (!name.endsWith('_e2e')) throw new Error(`Refusing to drop the database ${name}`);

  const admin = new Client({ connectionString: withDatabase(databaseUrl, 'postgres') });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();

  const options = { cwd: resolve(__dirname, '..'), stdio: 'inherit' } as const;
  execFileSync('bunx', ['prisma', 'migrate', 'deploy'], options);
  execFileSync('bun', ['prisma/seed.ts'], options);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
