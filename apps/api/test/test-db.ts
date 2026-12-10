import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/client';
import { testDatabaseUrl } from './db-urls';

/** Creates a PrismaClient pointed at the local integration test database. */
export function createTestPrisma(database?: string): PrismaClient {
  const connectionString = testDatabaseUrl(database);
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}
