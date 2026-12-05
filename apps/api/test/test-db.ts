import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/client';
import { TEST_DB_NAME, withDatabase } from './global-setup';

/** Connection string of the integration test database. */
export function testDatabaseUrl(): string {
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error('DATABASE_URL is required');
  return withDatabase(base, TEST_DB_NAME);
}

/** Creates a PrismaClient pointed at the integration test database. */
export function createTestPrisma(): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: testDatabaseUrl() }) });
}
