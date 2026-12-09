import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '../setup/db-setup';
import { createExerciseType, setupBasicExerciseTypes } from '../setup/test-helpers';
import {
  fetchSectionsForPractiseSession,
  fetchSectionsWithCategories,
} from '~/services/sections.server';
import {
  createSessionsForSeason,
  fetchSeasonCoverage,
  fetchSeasonHints,
} from '~/services/seasons.server';

// Tekniikka has two subcategories: Puttaaminen and Rystyheitto. The drills
// section links only Tekniikka, so it covers all three (ADR-0011).
describe('sections cover whole branches', () => {
  let technique: { id: string };
  let putting: { id: string };
  let backhand: { id: string };
  let drills: { id: string };
  let backhandDrill: { id: string };

  beforeEach(async () => {
    // The global setup truncates exercise_types CASCADE, which leaves
    // practice sessions, seasons and sections in place.
    await db.practiceSession.deleteMany({});
    await db.season.deleteMany({});
    await db.section.deleteMany({});

    ({ technique, putting, backhand } = await setupBasicExerciseTypes());
    drills = await db.section.create({ data: { slug: 'drills', order: 1 } });
    await db.sectionExerciseType.create({
      data: { sectionId: drills.id, exerciseTypeId: technique.id },
    });
    backhandDrill = await db.exercise.create({
      data: {
        slug: 'backhand-drill',
        name: 'Backhand drill',
        content: '',
        duration: 10,
        exerciseTypeId: backhand.id,
      },
    });
  });

  async function drillsSection() {
    const { sections } = await fetchSectionsWithCategories('fi');
    return sections.find(section => section.id === drills.id)!;
  }

  // Creates a season whose sessions, a day apart, each hold one item in the
  // drills section with the given category.
  async function createSeasonWithItems(categoryIds: string[]) {
    const season = await db.season.create({ data: { slug: 'autumn', name: 'Autumn' } });
    for (const [index, exerciseTypeId] of categoryIds.entries()) {
      await db.practiceSession.create({
        data: {
          slug: `autumn-${index}`,
          sessionLength: 60,
          seasonId: season.id,
          scheduledAt: new Date(Date.UTC(2026, 8, index + 1, 15)),
          sectionItems: { create: { sectionId: drills.id, exerciseTypeId, order: 1 } },
        },
      });
    }
    return season;
  }

  describe('fetchSectionsWithCategories', () => {
    it('covers every subcategory of a linked parent, with its exercises', async () => {
      const section = await drillsSection();

      expect(section.categories).toEqual([
        { id: technique.id, name: 'Tekniikka', depth: 0, exercises: [] },
        { id: putting.id, name: 'Puttaaminen', depth: 1, exercises: [] },
        {
          id: backhand.id,
          name: 'Rystyheitto',
          depth: 1,
          exercises: [{ id: backhandDrill.id, name: 'Backhand drill' }],
        },
      ]);
    });

    it('lists a category once when two links in the section reach it', async () => {
      await db.sectionExerciseType.create({
        data: { sectionId: drills.id, exerciseTypeId: backhand.id },
      });

      const section = await drillsSection();

      expect(section.categories.map(category => category.id)).toEqual([
        technique.id,
        putting.id,
        backhand.id,
      ]);
    });

    it('names every category, including ones no section covers', async () => {
      const closing = await createExerciseType('closing', { fi: 'Lopetus', en: 'Closing' });

      const { categoryNames } = await fetchSectionsWithCategories('en');

      expect(categoryNames[closing.id]).toBe('Closing');
      expect(categoryNames[backhand.id]).toBe('Backhand');
    });
  });

  it("offers a linked parent's subcategories in the session form, indented", async () => {
    const { sections } = await fetchSectionsForPractiseSession('fi');
    const section = sections.find(candidate => candidate.id === drills.id)!;

    expect(section.items).toEqual([
      { value: technique.id, label: 'Tekniikka', depth: 0 },
      { value: putting.id, label: 'Puttaaminen', depth: 1 },
      {
        value: backhand.id,
        label: 'Rystyheitto',
        depth: 1,
        exercises: [{ value: backhandDrill.id, label: 'Backhand drill' }],
      },
    ]);
  });

  it("generates from a linked parent's subcategories", async () => {
    const season = await db.season.create({ data: { slug: 'autumn', name: 'Autumn' } });

    await createSessionsForSeason({
      season,
      sections: [await drillsSection()],
      rows: [{ date: '2026-12-15', startTime: '18:00', endTime: '19:30' }],
      existingSessionCount: 0,
    });

    const items = await db.practiceSessionSectionItem.findMany({
      where: { practiceSession: { seasonId: season.id } },
    });
    // The branch's only exercise is in Rystyheitto, below the linked Tekniikka
    expect(items.map(({ exerciseTypeId, exerciseId }) => ({ exerciseTypeId, exerciseId }))).toEqual(
      [{ exerciseTypeId: backhand.id, exerciseId: backhandDrill.id }]
    );
  });

  it("counts a linked parent's subcategories in per-section coverage", async () => {
    await createSeasonWithItems([backhand.id]);

    const coverage = await fetchSeasonCoverage('autumn', 'fi');

    const section = coverage!.perSection.find(row => row.id === drills.id)!;
    expect(
      section.types
        .map(({ id, appearances }) => ({ id, appearances }))
        .sort((a, b) => a.id.localeCompare(b.id))
    ).toEqual(
      [
        { id: technique.id, appearances: 0 },
        { id: putting.id, appearances: 0 },
        { id: backhand.id, appearances: 1 },
      ].sort((a, b) => a.id.localeCompare(b.id))
    );
  });

  it('counts an item whose category the section no longer covers, by its name', async () => {
    const closing = await createExerciseType('closing', { fi: 'Lopetus', en: 'Closing' });
    await createSeasonWithItems([closing.id, backhand.id]);

    const coverage = await fetchSeasonCoverage('autumn', 'en');

    const section = coverage!.perSection.find(row => row.id === drills.id)!;
    expect(section.types.find(type => type.id === closing.id)).toEqual({
      id: closing.id,
      name: 'Closing',
      appearances: 1,
      lastSeen: new Date(Date.UTC(2026, 8, 1, 15)),
      eligible: false,
    });
    expect(section.types.filter(type => type.eligible).map(type => type.id)).toEqual(
      expect.arrayContaining([technique.id, putting.id, backhand.id])
    );
    expect(coverage!.perType.find(type => type.id === closing.id)?.name).toBe('Closing');
  });

  it("hints at a linked parent's subcategory that hasn't been used for a while", async () => {
    await createSeasonWithItems([backhand.id, putting.id, putting.id, putting.id]);

    const hints = await fetchSeasonHints('autumn', 'fi');

    expect(hints!.staleTypes).toEqual([
      { typeId: backhand.id, typeName: 'Rystyheitto', sessionsSinceLastUse: 3 },
    ]);
  });
});
