import { queryExercisesByIds } from '~/repositories/queryExercisesByIds.server';

export type SessionItemInput = {
  sectionId: string;
  exerciseTypeId: string;
  exerciseId: string | null;
};

export type SessionItemData = SessionItemInput & {
  order: number;
};

// Shown in the session form when an exercise was deleted after the form loaded.
export const UNKNOWN_EXERCISE_MESSAGE =
  'An exercise in this session no longer exists. Reload the page and try again.';

export class UnknownExerciseError extends Error {
  constructor(exerciseId: string) {
    super(`Exercise ${exerciseId} does not exist`);
    this.name = 'UnknownExerciseError';
  }
}

// Builds the session item rows for every writer: the session form's create
// and update, and the season generator. An item with an exercise takes the
// exercise's category, whatever category it came with, so an item's category
// always equals its exercise's (ADR-0011). Items are numbered from 1 within
// their section, in the order given.
export async function buildSessionItems(items: SessionItemInput[]): Promise<SessionItemData[]> {
  const exerciseIds = [
    ...new Set(items.flatMap(item => (item.exerciseId ? [item.exerciseId] : []))),
  ];
  const exercises = exerciseIds.length > 0 ? await queryExercisesByIds(exerciseIds) : [];
  const categoryByExerciseId = new Map(
    exercises.map(exercise => [exercise.id, exercise.exerciseTypeId])
  );
  const countBySection = new Map<string, number>();

  return items.map(item => {
    let exerciseTypeId = item.exerciseTypeId;
    if (item.exerciseId) {
      const exerciseCategoryId = categoryByExerciseId.get(item.exerciseId);
      if (!exerciseCategoryId) {
        throw new UnknownExerciseError(item.exerciseId);
      }
      exerciseTypeId = exerciseCategoryId;
    }

    const order = (countBySection.get(item.sectionId) ?? 0) + 1;
    countBySection.set(item.sectionId, order);

    return {
      sectionId: item.sectionId,
      exerciseTypeId,
      exerciseId: item.exerciseId,
      order,
    };
  });
}
