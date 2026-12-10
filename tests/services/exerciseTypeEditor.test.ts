import { Prisma } from '@prisma/client';
import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '../setup/db-setup';
import { setupBasicExerciseTypes } from '../setup/test-helpers';
import {
  createExerciseType,
  deleteExerciseType,
  ExerciseTypeInUseError,
  fetchExerciseTypeEditor,
  fetchExerciseTypeList,
  fetchExerciseTypeOptions,
  fetchExerciseTypeParentOptions,
  InvalidParentError,
  PARENT_IN_OWN_BRANCH_MESSAGE,
  UNKNOWN_PARENT_MESSAGE,
  updateExerciseType,
} from '~/services/exerciseTypes.server';
import { fetchSectionsWithCategories } from '~/services/sections.server';
import { flattenExerciseTypeTree } from '~/utils/exerciseTypeTree';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// Tekniikka has two subcategories, Puttaaminen and Rystyheitto. The drills
// section links Tekniikka, so it covers both.
describe('exercise type editor', () => {
  let technique: { id: string };
  let putting: { id: string };
  let backhand: { id: string };
  let drills: { id: string };

  beforeEach(async () => {
    // The global setup truncates exercise_types CASCADE, which leaves
    // practice sessions, seasons and sections in place.
    await db.practiceSession.deleteMany({});
    await db.season.deleteMany({});
    await db.section.deleteMany({});

    ({ technique, putting, backhand } = await setupBasicExerciseTypes());
    drills = await db.section.create({
      data: {
        slug: 'drills',
        order: 1,
        translations: { create: { language: 'fi', name: 'Harjoitteet' } },
      },
    });
    await db.sectionExerciseType.create({
      data: { sectionId: drills.id, exerciseTypeId: technique.id },
    });
  });

  async function flatNames(language = 'fi') {
    return flattenExerciseTypeTree(await fetchExerciseTypeOptions(language)).map(
      ({ name, depth }) => [name, depth]
    );
  }

  async function drillsCategoryIds() {
    const { sections } = await fetchSectionsWithCategories('fi');
    return sections
      .find(section => section.id === drills.id)!
      .categories.map(category => category.id);
  }

  async function addExercise(exerciseTypeId: string) {
    return db.exercise.create({
      data: {
        slug: `drill-${exerciseTypeId}`,
        name: 'Drill',
        content: '',
        duration: 10,
        exerciseTypeId,
      },
    });
  }

  // A session item without an exercise, like the coach's "some Tekniikka"
  async function addLooseSessionItem(exerciseTypeId: string) {
    await db.practiceSession.create({
      data: {
        slug: `session-${exerciseTypeId}`,
        sessionLength: 60,
        sectionItems: { create: { sectionId: drills.id, exerciseTypeId, order: 1 } },
      },
    });
  }

  describe('createExerciseType', () => {
    it('creates a top-level category with a slug from the Finnish name and a random id', async () => {
      const { slug } = await createExerciseType({
        nameFi: 'Pelitilanteet',
        nameEn: 'Game situations',
        parentId: null,
      });

      const created = await db.exerciseType.findUniqueOrThrow({
        where: { slug },
        include: { translations: { orderBy: { language: 'asc' } } },
      });
      expect(slug).toBe('pelitilanteet');
      expect(created.id).toMatch(UUID_PATTERN);
      expect(created.parentId).toBeNull();
      expect(created.translations.map(({ language, name }) => [language, name])).toEqual([
        ['en', 'Game situations'],
        ['fi', 'Pelitilanteet'],
      ]);
    });

    it('creates a category at any level, and a section linking an ancestor covers it', async () => {
      const { slug } = await createExerciseType({
        nameFi: 'Lähiputit',
        parentId: putting.id,
      });
      const created = await db.exerciseType.findUniqueOrThrow({ where: { slug } });

      expect(await flatNames()).toEqual([
        ['Tekniikka', 0],
        ['Puttaaminen', 1],
        ['Lähiputit', 2],
        ['Rystyheitto', 1],
      ]);
      expect(await drillsCategoryIds()).toContain(created.id);
    });

    it('shows the Finnish name when the English name is missing', async () => {
      await createExerciseType({ nameFi: 'Lähiputit', parentId: putting.id });

      expect(await flatNames('en')).toContainEqual(['Lähiputit', 2]);
    });

    it('makes the slug unique', async () => {
      const first = await createExerciseType({ nameFi: 'Putit', parentId: null });
      const second = await createExerciseType({ nameFi: 'Putit', parentId: technique.id });

      expect([first.slug, second.slug]).toEqual(['putit', 'putit-2']);
    });

    it('falls back to a fixed slug when the name has no letters or digits', async () => {
      const { slug } = await createExerciseType({ nameFi: '!!!', parentId: null });

      expect(slug).toBe('exercise-type');
    });

    it('rejects a parent that does not exist', async () => {
      await expect(
        createExerciseType({ nameFi: 'Orpo', parentId: 'no-such-category' })
      ).rejects.toThrow(new InvalidParentError(UNKNOWN_PARENT_MESSAGE));
      expect(await db.exerciseType.count()).toBe(3);
    });
  });

  describe('updateExerciseType', () => {
    it('renames a category without changing its slug or id', async () => {
      await updateExerciseType(putting.id, {
        nameFi: 'Puttaus',
        nameEn: 'Putting practice',
        parentId: technique.id,
      });

      const renamed = await db.exerciseType.findUniqueOrThrow({
        where: { id: putting.id },
        include: { translations: { orderBy: { language: 'asc' } } },
      });
      expect(renamed.slug).toBe('putting');
      expect(renamed.translations.map(({ language, name }) => [language, name])).toEqual([
        ['en', 'Putting practice'],
        ['fi', 'Puttaus'],
      ]);
    });

    it('removes the English name when it is cleared, so the Finnish name shows', async () => {
      await updateExerciseType(putting.id, { nameFi: 'Puttaaminen', parentId: technique.id });

      expect(await flatNames('en')).toContainEqual(['Puttaaminen', 1]);
      expect(
        await db.exerciseTypeTranslation.count({
          where: { exerciseTypeId: putting.id, language: 'en' },
        })
      ).toBe(0);
    });

    it('rejects moving a category under itself or one of its descendants', async () => {
      const short = await createExerciseType({ nameFi: 'Lähiputit', parentId: putting.id });
      const shortId = (await db.exerciseType.findUniqueOrThrow({ where: { slug: short.slug } })).id;

      for (const parentId of [technique.id, putting.id, shortId]) {
        await expect(
          updateExerciseType(technique.id, { nameFi: 'Tekniikka', parentId })
        ).rejects.toThrow(new InvalidParentError(PARENT_IN_OWN_BRANCH_MESSAGE));
      }
      expect(
        (await db.exerciseType.findUniqueOrThrow({ where: { id: technique.id } })).parentId
      ).toBeNull();
    });

    it('moves the whole branch, and sections follow the move', async () => {
      const { slug } = await createExerciseType({ nameFi: 'Alku', parentId: null });
      const intro = await db.exerciseType.findUniqueOrThrow({ where: { slug } });
      const { slug: shortSlug } = await createExerciseType({
        nameFi: 'Lähiputit',
        parentId: putting.id,
      });
      const short = await db.exerciseType.findUniqueOrThrow({ where: { slug: shortSlug } });

      await updateExerciseType(putting.id, { nameFi: 'Puttaaminen', parentId: intro.id });

      expect(await flatNames()).toEqual([
        ['Alku', 0],
        ['Puttaaminen', 1],
        ['Lähiputit', 2],
        ['Tekniikka', 0],
        ['Rystyheitto', 1],
      ]);
      // Drills links Tekniikka, so the moved branch has left it.
      expect(await drillsCategoryIds()).toEqual([technique.id, backhand.id]);

      await db.sectionExerciseType.create({
        data: { sectionId: drills.id, exerciseTypeId: intro.id },
      });
      expect(await drillsCategoryIds()).toEqual([
        intro.id,
        putting.id,
        short.id,
        technique.id,
        backhand.id,
      ]);
    });

    it('moves a category to the top level', async () => {
      await updateExerciseType(backhand.id, { nameFi: 'Rystyheitto', parentId: null });

      expect(await flatNames()).toEqual([
        ['Rystyheitto', 0],
        ['Tekniikka', 0],
        ['Puttaaminen', 1],
      ]);
    });
  });

  describe('fetchExerciseTypeEditor', () => {
    it('returns the names, and parent options without the category and its descendants', async () => {
      const editor = await fetchExerciseTypeEditor('technique', 'fi');

      expect(editor?.exerciseType).toEqual({
        id: technique.id,
        slug: 'technique',
        nameFi: 'Tekniikka',
        nameEn: 'Technique',
        parentId: null,
      });
      expect(editor?.parentOptions).toEqual([]);

      const puttingEditor = await fetchExerciseTypeEditor('putting', 'fi');
      expect(puttingEditor?.parentOptions.map(option => option.id)).toEqual([
        technique.id,
        backhand.id,
      ]);
    });

    it('counts subtypes, exercises and session items, and names the linked sections', async () => {
      await addExercise(technique.id);
      await addLooseSessionItem(technique.id);

      const editor = await fetchExerciseTypeEditor('technique', 'fi');

      expect(editor?.usage).toEqual({
        subtypes: 2,
        exercises: 1,
        sessionItems: 1,
        sections: ['Harjoitteet'],
      });
    });

    it('returns null for an unknown slug', async () => {
      expect(await fetchExerciseTypeEditor('no-such-slug', 'fi')).toBeNull();
    });
  });

  describe('fetchExerciseTypeList and fetchExerciseTypeParentOptions', () => {
    it('lists the tree with each category’s own exercise count', async () => {
      await addExercise(backhand.id);

      expect(await fetchExerciseTypeList('fi')).toEqual([
        {
          id: technique.id,
          slug: 'technique',
          name: 'Tekniikka',
          exerciseCount: 0,
          children: [
            {
              id: putting.id,
              slug: 'putting',
              name: 'Puttaaminen',
              exerciseCount: 0,
              children: [],
            },
            {
              id: backhand.id,
              slug: 'backhand',
              name: 'Rystyheitto',
              exerciseCount: 1,
              children: [],
            },
          ],
        },
      ]);
    });

    it('offers every category as a parent for a new one', async () => {
      expect(await fetchExerciseTypeParentOptions('fi')).toEqual([
        { id: technique.id, name: 'Tekniikka', depth: 0 },
        { id: putting.id, name: 'Puttaaminen', depth: 1 },
        { id: backhand.id, name: 'Rystyheitto', depth: 1 },
      ]);
    });
  });

  describe('deleteExerciseType', () => {
    it('deletes an empty category with its translations and section links', async () => {
      await db.sectionExerciseType.create({
        data: { sectionId: drills.id, exerciseTypeId: putting.id },
      });

      await deleteExerciseType(putting.id);

      expect(await db.exerciseType.findUnique({ where: { id: putting.id } })).toBeNull();
      expect(
        await db.exerciseTypeTranslation.count({ where: { exerciseTypeId: putting.id } })
      ).toBe(0);
      expect(await db.sectionExerciseType.count({ where: { exerciseTypeId: putting.id } })).toBe(0);
    });

    it('refuses while subcategories, exercises or session items refer to it', async () => {
      await addExercise(putting.id);
      await addLooseSessionItem(backhand.id);

      for (const id of [technique.id, putting.id, backhand.id]) {
        await expect(deleteExerciseType(id)).rejects.toBeInstanceOf(ExerciseTypeInUseError);
      }
      expect(await db.exerciseType.count()).toBe(3);
    });
  });

  // The foreign keys themselves, without the service (ADR-0011)
  describe('ON DELETE RESTRICT', () => {
    async function expectForeignKeyFailure(promise: Promise<unknown>) {
      const error = await promise.then(
        () => null,
        (caught: unknown) => caught
      );
      expect(error).toBeInstanceOf(Prisma.PrismaClientKnownRequestError);
      expect((error as Prisma.PrismaClientKnownRequestError).code).toBe('P2003');
    }

    it('keeps a category that has subcategories', async () => {
      await expectForeignKeyFailure(db.exerciseType.delete({ where: { id: technique.id } }));
    });

    it('keeps a category that session items refer to', async () => {
      await addLooseSessionItem(putting.id);

      await expectForeignKeyFailure(db.exerciseType.delete({ where: { id: putting.id } }));
    });

    it('keeps a section that session items refer to', async () => {
      await addLooseSessionItem(putting.id);

      await expectForeignKeyFailure(db.section.delete({ where: { id: drills.id } }));
      expect(await db.practiceSessionSectionItem.count()).toBe(1);
    });
  });
});
