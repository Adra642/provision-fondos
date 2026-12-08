/**
 * Manual reset: `bun run db:reset-data -- --confirm [--allow-remote]`.
 * Accounts in Supabase Auth are not touched: base users are linked again by email when they
 * sign in. Run `db:seed` afterwards to apply SEED_PASSWORD to them.
 */
import { resolve } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import { config } from 'dotenv';
import { PrismaClient } from '../src/generated/client';
import { SupabaseReceiptStorage } from '../src/modules/storage/receipt-storage';
import { assertResetAllowed, resetDatabase } from './reset-core';
import { currentSeedPeriod } from './seed-core';

config({ path: resolve(__dirname, '../../..', process.env.ENV_FILE ?? '.env'), quiet: true });

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is required');
  const host = assertResetAllowed(databaseUrl, process.argv.slice(2));
  console.log(`Resetting the database on ${host}...`);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  try {
    const receipts = await resetDatabase(prisma, { period: currentSeedPeriod() });
    await removeReceipts(receipts);
    console.log('Reset completed: only the seed data remains.');
  } finally {
    await prisma.$disconnect();
  }
}

/** Deletes the stored receipts of the removed documents, when Supabase is configured. */
async function removeReceipts(paths: readonly string[]): Promise<void> {
  const url = process.env.SUPABASE_URL;
  if (!url || url.includes('<project>') || !process.env.SUPABASE_SECRET_KEY) return;
  const storage = new SupabaseReceiptStorage();
  for (const path of paths) await storage.remove(path);
  console.log(`Receipts removed: ${paths.length}.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
