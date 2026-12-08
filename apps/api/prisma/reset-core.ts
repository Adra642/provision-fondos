import type { PrismaClient } from '../src/generated/client';
import { type SeedOptions, seedDatabase } from './seed-core';

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1', '[::1]'];

/**
 * Guards of the destructive reset: it always needs `--confirm`, and a database that is not
 * on this machine also needs `--allow-remote`. Returns the target host.
 * Errors: throws when a flag is missing.
 */
export function assertResetAllowed(databaseUrl: string, args: readonly string[]): string {
  const host = new URL(databaseUrl).hostname;
  if (!args.includes('--confirm')) {
    throw new Error(`This deletes all data on ${host}. Run again with --confirm.`);
  }
  if (!LOCAL_HOSTS.includes(host) && !args.includes('--allow-remote')) {
    throw new Error(`${host} is not a local database. Add --allow-remote only if you are sure.`);
  }
  return host;
}

/**
 * Returns the database to its initial state: empties every table, restarts the ids and loads
 * the seed again, so only the base users remain. Returns the receipt paths that no longer
 * belong to any document.
 */
export async function resetDatabase(prisma: PrismaClient, options: SeedOptions): Promise<string[]> {
  const lines = await prisma.settlementLine.findMany({
    where: { receiptPath: { not: null } },
    select: { receiptPath: true },
  });
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename::text FROM pg_tables
    WHERE schemaname = current_schema() AND tablename <> '_prisma_migrations'`;
  // Names come from the database catalog, never from user input.
  const list = tables.map(({ tablename }) => `"${tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE ${list} RESTART IDENTITY CASCADE`);
  await seedDatabase(prisma, options);
  return lines.flatMap((line) => line.receiptPath ?? []);
}
