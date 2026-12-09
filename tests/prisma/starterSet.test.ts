import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { assertTestDatabase, db } from '../setup/db-setup';
import { seedStarterSet, starterSet } from '../../prisma/starterSet';

async function clearStarterTables() {
  await assertTestDatabase(db);
  await db.$executeRaw`TRUNCATE TABLE exercise_types, exercise_type_groups, sections RESTART IDENTITY CASCADE`;
}

async function countRows() {
  return {
    exerciseTypes: await db.exerciseType.count(),
    exerciseTypeTranslations: await db.exerciseTypeTranslation.count(),
    exerciseTypeGroups: await db.exerciseTypeGroup.count(),
    exerciseTypeGroupTranslations: await db.exerciseTypeGroupTranslation.count(),
    exerciseTypeGroupMembers: await db.exerciseTypeGroupMember.count(),
    sections: await db.section.count(),
    sectionTranslations: await db.sectionTranslation.count(),
    sectionDurationConfigs: await db.sectionDurationConfig.count(),
    sectionExerciseTypes: await db.sectionExerciseType.count(),
  };
}

const emptyCounts = {
  exerciseTypes: 0,
  exerciseTypeTranslations: 0,
  exerciseTypeGroups: 0,
  exerciseTypeGroupTranslations: 0,
  exerciseTypeGroupMembers: 0,
  sections: 0,
  sectionTranslations: 0,
  sectionDurationConfigs: 0,
  sectionExerciseTypes: 0,
};

describe('seedStarterSet', () => {
  beforeEach(clearStarterTables);
  afterAll(clearStarterTables);

  it('fills an empty database', async () => {
    await expect(seedStarterSet(db)).resolves.toEqual({ seeded: true });

    expect(await countRows()).toEqual({
      exerciseTypes: 18,
      exerciseTypeTranslations: 36,
      exerciseTypeGroups: 2,
      exerciseTypeGroupTranslations: 4,
      exerciseTypeGroupMembers: 25,
      sections: 5,
      sectionTranslations: 10,
      sectionDurationConfigs: 10,
      sectionExerciseTypes: 13,
    });
  });

  it('keeps the category IDs the crawler JSON refers to', async () => {
    await seedStarterSet(db);

    const technique = await db.exerciseType.findUnique({ where: { slug: 'technique' } });
    const backhand = await db.exerciseType.findUnique({ where: { slug: 'backhand' } });
    expect(technique?.id).toBe('267040e3-ca01-5b0b-a689-97afaff1456f');
    expect(backhand?.parentId).toBe(technique?.id);
  });

  it('creates the sections in order with their durations and categories', async () => {
    await seedStarterSet(db);

    const sections = await db.section.findMany({
      orderBy: { order: 'asc' },
      include: {
        translations: { where: { language: 'fi' } },
        durationConfigs: { orderBy: { sessionLength: 'asc' } },
        exerciseTypeLinks: { include: { exerciseType: true } },
      },
    });

    expect(
      sections.map(section => ({
        order: section.order,
        slug: section.slug,
        name: section.translations[0].name,
        durations: section.durationConfigs.map(config => [config.sessionLength, config.duration]),
        categories: section.exerciseTypeLinks.map(link => link.exerciseType.slug).sort(),
      }))
    ).toEqual([
      {
        order: 1,
        slug: 'introduction',
        name: 'Alku',
        durations: [
          [60, 5],
          [90, 5],
        ],
        categories: ['ob-rules', 'throwing-order'],
      },
      {
        order: 2,
        slug: 'warm-up',
        name: 'Alkulämmittely',
        durations: [
          [60, 10],
          [90, 20],
        ],
        categories: ['motor-skills', 'muscle-condition', 'strength'],
      },
      {
        order: 3,
        slug: 'games',
        name: 'Pelit, leikit ja haasteet',
        durations: [
          [60, 5],
          [90, 10],
        ],
        categories: ['putting-games', 'throwing-games', 'warm-up-games'],
      },
      {
        order: 4,
        slug: 'technique',
        name: 'Tekniikka',
        durations: [
          [60, 35],
          [90, 50],
        ],
        categories: ['backhand', 'driving', 'putting', 'sidearm'],
      },
      {
        order: 5,
        slug: 'closing',
        name: 'Lopetus',
        durations: [
          [60, 5],
          [90, 5],
        ],
        categories: ['closing'],
      },
    ]);
  });

  it('writes nothing when a category exists', async () => {
    await db.exerciseType.create({ data: { slug: 'existing' } });
    const before = await countRows();

    await expect(seedStarterSet(db)).resolves.toEqual({
      seeded: false,
      exerciseTypeCount: 1,
      sectionCount: 0,
    });
    expect(await countRows()).toEqual(before);
  });

  it('writes nothing when a section exists', async () => {
    await db.section.create({ data: { slug: 'existing', order: 1 } });
    const before = await countRows();

    await expect(seedStarterSet(db)).resolves.toEqual({
      seeded: false,
      exerciseTypeCount: 0,
      sectionCount: 1,
    });
    expect(await countRows()).toEqual(before);
  });

  it('writes nothing the second time', async () => {
    await seedStarterSet(db);
    const before = await countRows();

    await expect(seedStarterSet(db)).resolves.toMatchObject({ seeded: false });
    expect(await countRows()).toEqual(before);
  });

  it('leaves the database empty when an insert fails partway through', async () => {
    // The repeated section fails on the unique slug, after the categories,
    // groups and the other sections have been inserted.
    const failing = { ...starterSet, sections: [...starterSet.sections, starterSet.sections[0]] };

    await expect(seedStarterSet(db, failing)).rejects.toMatchObject({ code: 'P2002' });
    expect(await countRows()).toEqual(emptyCounts);
  });
});
