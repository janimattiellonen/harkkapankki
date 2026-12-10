import { readFileSync } from 'fs';
import path from 'path';
import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '../setup/db-setup';
import { setupBasicExerciseTypes } from '../setup/test-helpers';

// The migration runs once per database, so the test runs its SQL directly.
const migrationSql = readFileSync(
  path.resolve(
    __dirname,
    '../../prisma/migrations/20261210070000_make_exercise_duration_optional/migration.sql'
  ),
  'utf8'
);

// The file holds two statements, and $executeRawUnsafe runs one at a time.
const runMigration = async () => {
  const statements = migrationSql
    .split(';')
    .map(statement => statement.trim())
    .filter(statement => statement.replace(/^--.*$/gm, '').trim() !== '');

  for (const statement of statements) {
    await db.$executeRawUnsafe(statement);
  }
};

describe('migration: make the exercise duration optional', () => {
  let puttingTypeId: string;

  // The shared setup empties the tables before each test.
  beforeEach(async () => {
    ({
      putting: { id: puttingTypeId },
    } = await setupBasicExerciseTypes());
  });

  it('turns a duration of 0 into null and keeps the other durations', async () => {
    await db.exercise.createMany({
      data: [
        {
          slug: 'imported',
          name: 'Imported',
          content: 'x',
          duration: 0,
          exerciseTypeId: puttingTypeId,
        },
        { slug: 'timed', name: 'Timed', content: 'x', duration: 10, exerciseTypeId: puttingTypeId },
        {
          slug: 'unset',
          name: 'Unset',
          content: 'x',
          duration: null,
          exerciseTypeId: puttingTypeId,
        },
      ],
    });

    await runMigration();

    const exercises = await db.exercise.findMany({
      select: { slug: true, duration: true },
      orderBy: { slug: 'asc' },
    });
    expect(exercises).toEqual([
      { slug: 'imported', duration: null },
      { slug: 'timed', duration: 10 },
      { slug: 'unset', duration: null },
    ]);
  });
});
