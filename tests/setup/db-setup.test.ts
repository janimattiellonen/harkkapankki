import { describe, it, expect } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { assertTestDatabase, db } from './db-setup';

describe('assertTestDatabase', () => {
  it('accepts the test database', async () => {
    await expect(assertTestDatabase(db)).resolves.toBeUndefined();
  });

  it('throws when connected to any other database', async () => {
    // The server's maintenance database: always there, and only read here.
    const other = new PrismaClient({
      datasourceUrl: 'postgresql://postgres:postgres@localhost:5436/postgres',
    });

    try {
      await expect(assertTestDatabase(other)).rejects.toThrow(
        'Refusing to clean the database "postgres"'
      );
    } finally {
      await other.$disconnect();
    }
  });
});
