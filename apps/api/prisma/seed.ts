/** Seed entry point: `bun prisma/seed.ts`. Reads the root .env (Bun loads it from the repo root when run there). */
import { resolve } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import { config } from 'dotenv';
import { PrismaClient } from '../src/generated/client';
import { ensureAuthUser } from './seed-auth';
import { SEED_PEOPLE, seedDatabase } from './seed-core';

config({ path: resolve(__dirname, '../../..', process.env.ENV_FILE ?? '.env'), quiet: true });

async function main(): Promise<void> {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  try {
    const period = Number(
      new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Europe/Madrid' }).format(
        new Date(),
      ),
    );
    await seedDatabase(prisma, { period });
    await linkAuthUsers(prisma);
    console.log(`Seed completed for period ${period}.`);
  } finally {
    await prisma.$disconnect();
  }
}

/** Creates confirmed Supabase Auth users and links them. Skipped without Supabase credentials. */
async function linkAuthUsers(prisma: PrismaClient): Promise<void> {
  const url = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  const password = process.env.SEED_PASSWORD;
  if (!url || !secretKey || url.includes('<project>')) {
    console.log('Supabase credentials not set: Auth users skipped.');
    return;
  }
  if (!password) throw new Error('SEED_PASSWORD is required to create Auth users');
  for (const person of SEED_PEOPLE) {
    const authUserId = await ensureAuthUser({ url, secretKey, email: person.email, password });
    await prisma.person.updateMany({
      where: { email: person.email, status: 0 },
      data: { authUserId },
    });
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
