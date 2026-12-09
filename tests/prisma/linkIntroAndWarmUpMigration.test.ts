import { readFileSync } from 'fs';
import path from 'path';
import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { assertTestDatabase, db } from '../setup/db-setup';
import { seedStarterSet, starterSet, type StarterSet } from '../../prisma/starterSet';

// The migration runs once per database, so the tests run its SQL directly.
const migrationSql = readFileSync(
  path.resolve(
    __dirname,
    '../../prisma/migrations/20261209202625_link_intro_and_warm_up_categories_to_sections/migration.sql'
  ),
  'utf8'
);

const runMigration = () => db.$executeRawUnsafe(migrationSql);

// The starter set as it was before the migration: the Alku and Alkulämmittely
// sections link only to other categories, as on the development database.
const isNewLink = (sectionSlug: string, exerciseTypeSlug: string) =>
  ['introduction', 'warm-up'].includes(sectionSlug) && exerciseTypeSlug === sectionSlug;

const starterSetWithoutTheLinks: StarterSet = {
  ...starterSet,
  sections: starterSet.sections.map(section => ({
    ...section,
    exerciseTypeSlugs: section.exerciseTypeSlugs.filter(slug => !isNewLink(section.slug, slug)),
  })),
};

async function clearStarterTables() {
  await assertTestDatabase(db);
  await db.$executeRaw`TRUNCATE TABLE exercise_types, sections RESTART IDENTITY CASCADE`;
}

async function readLinks() {
  const links = await db.sectionExerciseType.findMany({
    include: { section: true, exerciseType: true },
    orderBy: { id: 'asc' },
  });

  return links.map(link => ({
    id: link.id,
    link: `${link.section.slug} -> ${link.exerciseType.slug}`,
    updatedAt: link.updatedAt,
  }));
}

describe('migration: link the Alku and Alkulämmittely categories to their sections', () => {
  beforeEach(clearStarterTables);
  afterAll(clearStarterTables);

  it('does nothing on an empty database', async () => {
    await expect(runMigration()).resolves.toBe(0);
    expect(await readLinks()).toEqual([]);
  });

  it('adds the two links and leaves the existing links unchanged', async () => {
    await seedStarterSet(db, starterSetWithoutTheLinks);
    const before = await readLinks();
    expect(before).toHaveLength(13);

    await expect(runMigration()).resolves.toBe(2);

    const after = await readLinks();
    const added = after.filter(link => !before.some(existing => existing.id === link.id));
    expect(after).toEqual(expect.arrayContaining(before));
    expect(added.map(link => link.link).sort()).toEqual([
      'introduction -> introduction',
      'warm-up -> warm-up',
    ]);
  });

  it('skips links that already exist, as on a database seeded after this change', async () => {
    await seedStarterSet(db);
    const before = await readLinks();

    await expect(runMigration()).resolves.toBe(0);
    expect(await readLinks()).toEqual(before);
  });
});
