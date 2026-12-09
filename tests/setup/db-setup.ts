import { beforeEach, afterAll } from 'vitest';
import type { PrismaClient } from '@prisma/client';

const TEST_DATABASE = 'harkka_db_test';

// Override DATABASE_URL for tests BEFORE importing db
process.env.DATABASE_URL = `postgresql://postgres:postgres@localhost:5436/${TEST_DATABASE}`;

// Import db from the application's db singleton
import { db } from '~/utils/db.server';

/**
 * Throws unless the client is connected to the test database. DATABASE_URL is
 * set above, but only the server can tell which database the client reached.
 * Call this before anything that deletes test data.
 */
export async function assertTestDatabase(client: PrismaClient): Promise<void> {
  const [{ name }] = await client.$queryRaw<{ name: string }[]>`SELECT current_database() AS name`;

  if (name !== TEST_DATABASE) {
    throw new Error(
      `Refusing to clean the database "${name}": tests may only clean ${TEST_DATABASE}.`
    );
  }
}

// Run before each test
beforeEach(async context => {
  // Only clean database for tests that need it (skip for tests that don't use the database)
  // Check if the test file path includes '/services/' to determine if it needs DB cleanup
  const testPath = context.task.file?.filepath || '';
  const needsDbCleanup = testPath.includes('/services/') || testPath.includes('\\services\\');

  if (!needsDbCleanup) {
    return;
  }

  await assertTestDatabase(db);

  // Clean all tables - use TRUNCATE with CASCADE for efficiency
  await db.$executeRaw`TRUNCATE TABLE exercise_types RESTART IDENTITY CASCADE`;
});

// Run once after all tests
afterAll(async () => {
  await db.$disconnect();
});

export { db };
