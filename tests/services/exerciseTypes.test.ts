import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { db } from '../setup/db-setup';
import { createExerciseType } from '../setup/test-helpers';
import { fetchExerciseTypeOptions } from '~/services/exerciseTypes.server';
import { createExercise, fetchExerciseById, fetchExercises } from '~/services/exercises.server';
import { flattenExerciseTypeTree } from '~/utils/exerciseTypeTree';

// Tekniikka > Heittäminen > Rystyheitto > Pitkä is four levels deep.
async function createDeepTree() {
  const technique = await createExerciseType('technique', { fi: 'Tekniikka', en: 'Technique' });
  const driving = await createExerciseType(
    'driving',
    { fi: 'Heittäminen', en: 'Driving' },
    technique.id
  );
  const backhand = await createExerciseType(
    'backhand',
    { fi: 'Rystyheitto', en: 'Backhand' },
    driving.id
  );
  const long = await createExerciseType('long', { fi: 'Pitkä', en: 'Long' }, backhand.id);
  const putting = await createExerciseType(
    'putting',
    { fi: 'Puttaaminen', en: 'Putting' },
    technique.id
  );
  const intro = await createExerciseType('introduction', { fi: 'Alku', en: 'Introduction' });

  return { technique, driving, backhand, long, putting, intro };
}

describe('Exercise type service - fetchExerciseTypeOptions', () => {
  it('lists every category at any depth, sorted by name at every level', async () => {
    const { intro, technique, driving, backhand, long, putting } = await createDeepTree();

    const flat = flattenExerciseTypeTree(await fetchExerciseTypeOptions('fi'));

    expect(flat.map(({ id, depth }) => [id, depth])).toEqual([
      [intro.id, 0],
      [technique.id, 0],
      [driving.id, 1],
      [backhand.id, 2],
      [long.id, 3],
      [putting.id, 1],
    ]);
  });

  it('shows the Finnish name, not the slug, when a translation is missing', async () => {
    await db.exerciseType.create({
      data: {
        slug: 'closing',
        translations: { create: [{ language: 'fi', name: 'Lopetus' }] },
      },
    });

    const [closing] = await fetchExerciseTypeOptions('en');

    expect(closing.name).toBe('Lopetus');
  });
});

describe('Exercise service - category paths', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  let longTypeId: string;
  let puttingTypeId: string;

  beforeEach(async () => {
    const { long, putting } = await createDeepTree();
    longTypeId = long.id;
    puttingTypeId = putting.id;
  });

  it('shows the full path of a category at depth 4', async () => {
    const exercise = await createExercise({
      name: 'Long drive',
      content: 'Throw far',
      duration: 10,
      exerciseTypeId: longTypeId,
    });

    const fetched = await fetchExerciseById(exercise.id, 'en');

    expect(fetched?.exerciseTypePath).toBe('Technique / Driving / Backhand / Long');
  });

  it('loads the list with one category query, however many exercises it has', async () => {
    for (const [name, exerciseTypeId] of [
      ['Long drive', longTypeId],
      ['Circle putt', puttingTypeId],
      ['Hyzer drive', longTypeId],
    ]) {
      await createExercise({ name, content: 'x', duration: 5, exerciseTypeId });
    }
    const findMany = vi.spyOn(db.exerciseType, 'findMany');
    const findUnique = vi.spyOn(db.exerciseType, 'findUnique');

    const exercises = await fetchExercises('fi');

    expect(exercises.map(exercise => exercise.exerciseTypePath)).toEqual([
      'Tekniikka / Puttaaminen',
      'Tekniikka / Heittäminen / Rystyheitto / Pitkä',
      'Tekniikka / Heittäminen / Rystyheitto / Pitkä',
    ]);
    expect(findMany).toHaveBeenCalledTimes(1);
    expect(findUnique).not.toHaveBeenCalled();
  });
});
