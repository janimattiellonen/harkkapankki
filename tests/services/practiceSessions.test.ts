import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '../setup/db-setup';
import { setupBasicExerciseTypes } from '../setup/test-helpers';
import { createPracticeSession, updatePracticeSession } from '~/services/practiceSessions.server';
import { createSessionsForSeason } from '~/services/seasons.server';
import { buildSessionItems, UnknownExerciseError } from '~/services/sessionItems.server';
import { fetchSectionsWithCategories } from '~/services/sections.server';

async function createSection(slug: string, order: number) {
  return db.section.create({ data: { slug, order } });
}

async function createExerciseIn(exerciseTypeId: string, slug: string) {
  return db.exercise.create({
    data: { slug, name: slug, content: '', duration: 10, exerciseTypeId },
  });
}

async function readItems(practiceSessionId: string) {
  const items = await db.practiceSessionSectionItem.findMany({
    where: { practiceSessionId },
    orderBy: [{ sectionId: 'asc' }, { order: 'asc' }],
  });

  return items.map(({ sectionId, exerciseTypeId, exerciseId, order }) => ({
    sectionId,
    exerciseTypeId,
    exerciseId,
    order,
  }));
}

describe('session items', () => {
  let technique: { id: string };
  let putting: { id: string };
  let backhand: { id: string };
  let warmUp: { id: string };
  let drills: { id: string };
  let puttingExercise: { id: string };

  beforeEach(async () => {
    // The global setup truncates exercise_types CASCADE, which leaves
    // practice sessions, seasons and sections in place.
    await db.practiceSession.deleteMany({});
    await db.season.deleteMany({});
    await db.section.deleteMany({});

    ({ technique, putting, backhand } = await setupBasicExerciseTypes());
    warmUp = await createSection('warm-up', 1);
    drills = await createSection('drills', 2);
    puttingExercise = await createExerciseIn(putting.id, 'circle-putting');
  });

  describe('buildSessionItems', () => {
    it("takes an item's category from its exercise", async () => {
      const items = await buildSessionItems([
        { sectionId: drills.id, exerciseTypeId: backhand.id, exerciseId: puttingExercise.id },
      ]);

      expect(items).toEqual([
        {
          sectionId: drills.id,
          exerciseTypeId: putting.id,
          exerciseId: puttingExercise.id,
          order: 1,
        },
      ]);
    });

    it('keeps the category of an item without an exercise', async () => {
      const items = await buildSessionItems([
        { sectionId: drills.id, exerciseTypeId: technique.id, exerciseId: null },
      ]);

      expect(items).toEqual([
        { sectionId: drills.id, exerciseTypeId: technique.id, exerciseId: null, order: 1 },
      ]);
    });

    it('numbers the items from 1 within each section', async () => {
      const items = await buildSessionItems([
        { sectionId: warmUp.id, exerciseTypeId: technique.id, exerciseId: null },
        { sectionId: drills.id, exerciseTypeId: putting.id, exerciseId: puttingExercise.id },
        { sectionId: warmUp.id, exerciseTypeId: backhand.id, exerciseId: null },
        { sectionId: drills.id, exerciseTypeId: putting.id, exerciseId: null },
      ]);

      expect(items.map(item => [item.sectionId, item.order])).toEqual([
        [warmUp.id, 1],
        [drills.id, 1],
        [warmUp.id, 2],
        [drills.id, 2],
      ]);
    });

    it('rejects an exercise that does not exist', async () => {
      await expect(
        buildSessionItems([
          {
            sectionId: drills.id,
            exerciseTypeId: putting.id,
            exerciseId: '00000000-0000-4000-8000-000000000000',
          },
        ])
      ).rejects.toBeInstanceOf(UnknownExerciseError);
    });
  });

  describe('createPracticeSession', () => {
    it("stores an item with its exercise's category, not the category it was posted with", async () => {
      const session = await createPracticeSession({
        name: 'Tuesday',
        sessionLength: 90,
        selectedItems: [
          { sectionId: drills.id, itemValue: backhand.id, exerciseId: puttingExercise.id },
          { sectionId: drills.id, itemValue: backhand.id },
        ],
      });

      expect(await readItems(session.id)).toEqual([
        {
          sectionId: drills.id,
          exerciseTypeId: putting.id,
          exerciseId: puttingExercise.id,
          order: 1,
        },
        { sectionId: drills.id, exerciseTypeId: backhand.id, exerciseId: null, order: 2 },
      ]);
    });
  });

  describe('updatePracticeSession', () => {
    it("stores an item with its exercise's category, not the category it was posted with", async () => {
      const session = await createPracticeSession({
        name: 'Tuesday',
        sessionLength: 90,
        selectedItems: [{ sectionId: warmUp.id, itemValue: technique.id }],
      });

      await updatePracticeSession({
        id: session.id,
        name: 'Tuesday',
        sessionLength: 90,
        selectedItems: [
          { sectionId: drills.id, itemValue: technique.id, exerciseId: puttingExercise.id },
        ],
      });

      expect(await readItems(session.id)).toEqual([
        {
          sectionId: drills.id,
          exerciseTypeId: putting.id,
          exerciseId: puttingExercise.id,
          order: 1,
        },
      ]);
    });
  });

  describe('createSessionsForSeason', () => {
    it('builds the generated items with the shared helper', async () => {
      await db.sectionExerciseType.create({
        data: { sectionId: drills.id, exerciseTypeId: putting.id },
      });
      const season = await db.season.create({ data: { slug: 'autumn', name: 'Autumn' } });
      const sections = (await fetchSectionsWithCategories('fi')).sections.filter(
        section => section.id === drills.id
      );

      await createSessionsForSeason({
        season,
        sections,
        rows: [{ date: '2026-12-15', startTime: '18:00', endTime: '19:30' }],
        existingSessionCount: 0,
      });

      const session = await db.practiceSession.findFirstOrThrow({
        where: { seasonId: season.id },
      });
      expect(await readItems(session.id)).toEqual([
        {
          sectionId: drills.id,
          exerciseTypeId: putting.id,
          exerciseId: puttingExercise.id,
          order: 1,
        },
      ]);
    });

    it('rejects with UnknownExerciseError and creates nothing when a generated exercise is gone', async () => {
      await db.sectionExerciseType.create({
        data: { sectionId: drills.id, exerciseTypeId: putting.id },
      });
      const season = await db.season.create({ data: { slug: 'autumn', name: 'Autumn' } });
      const sections = (await fetchSectionsWithCategories('fi')).sections.filter(
        section => section.id === drills.id
      );
      await db.exercise.delete({ where: { id: puttingExercise.id } });

      await expect(
        createSessionsForSeason({
          season,
          sections,
          rows: [{ date: '2026-12-15', startTime: '18:00', endTime: '19:30' }],
          existingSessionCount: 0,
        })
      ).rejects.toBeInstanceOf(UnknownExerciseError);
      expect(await db.practiceSession.count({ where: { seasonId: season.id } })).toBe(0);
    });
  });
});
