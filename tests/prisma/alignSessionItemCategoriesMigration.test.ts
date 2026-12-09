import { readFileSync } from 'fs';
import path from 'path';
import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { assertTestDatabase, db } from '../setup/db-setup';
import { setupBasicExerciseTypes } from '../setup/test-helpers';

// The migration runs once per database, so the tests run its SQL directly.
const migrationSql = readFileSync(
  path.resolve(
    __dirname,
    '../../prisma/migrations/20261209211543_align_session_item_categories_with_exercises/migration.sql'
  ),
  'utf8'
);

const runMigration = () => db.$executeRawUnsafe(migrationSql);

async function clearTables() {
  await assertTestDatabase(db);
  await db.$executeRaw`TRUNCATE TABLE exercise_types, sections, practice_sessions RESTART IDENTITY CASCADE`;
}

async function readItems() {
  const items = await db.practiceSessionSectionItem.findMany({ orderBy: { order: 'asc' } });
  return items.map(({ exerciseTypeId, exerciseId, updatedAt }) => ({
    exerciseTypeId,
    exerciseId,
    updatedAt,
  }));
}

describe("migration: align each session item's category with its exercise's", () => {
  let technique: { id: string };
  let putting: { id: string };
  let backhand: { id: string };
  let circle: { id: string };
  let ladder: { id: string };
  let addItem: (exerciseTypeId: string, exerciseId: string | null, order: number) => Promise<void>;

  beforeEach(async () => {
    await clearTables();

    ({ technique, putting, backhand } = await setupBasicExerciseTypes());
    const section = await db.section.create({ data: { slug: 'drills', order: 1 } });
    const session = await db.practiceSession.create({
      data: { slug: 'tuesday', sessionLength: 90 },
    });
    circle = await db.exercise.create({
      data: {
        slug: 'circle',
        name: 'Circle',
        content: '',
        duration: 10,
        exerciseTypeId: putting.id,
      },
    });
    ladder = await db.exercise.create({
      data: {
        slug: 'ladder',
        name: 'Ladder',
        content: '',
        duration: 10,
        exerciseTypeId: putting.id,
      },
    });

    addItem = async (exerciseTypeId, exerciseId, order) => {
      await db.practiceSessionSectionItem.create({
        data: {
          practiceSessionId: session.id,
          sectionId: section.id,
          exerciseTypeId,
          exerciseId,
          order,
        },
      });
    };
  });

  afterAll(clearTables);

  it('does nothing when every item already matches its exercise', async () => {
    await addItem(putting.id, circle.id, 1);
    await addItem(technique.id, null, 2);
    const before = await readItems();

    await expect(runMigration()).resolves.toBe(0);
    expect(await readItems()).toEqual(before);
  });

  it("sets an item's category to its exercise's and leaves the other items alone", async () => {
    await addItem(backhand.id, circle.id, 1);
    await addItem(putting.id, ladder.id, 2);
    await addItem(backhand.id, null, 3);
    const before = await readItems();

    await expect(runMigration()).resolves.toBe(1);

    const after = await readItems();
    expect(after[0]).toMatchObject({ exerciseTypeId: putting.id, exerciseId: circle.id });
    expect(after.slice(1)).toEqual(before.slice(1));
  });

  it('fails and changes nothing when an update would break the unique key', async () => {
    // The same exercise twice in one section, on two categories. Aligning
    // the second gives it the first one's key.
    await addItem(putting.id, circle.id, 1);
    await addItem(backhand.id, circle.id, 2);
    await addItem(technique.id, ladder.id, 3);
    const before = await readItems();

    await expect(runMigration()).rejects.toThrow();
    expect(await readItems()).toEqual(before);
  });
});
