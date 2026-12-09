import { db } from '~/utils/db.server';

/** How many exercises each category holds directly, for categories that hold any. */
export function queryExerciseCountsByType() {
  return db.exercise.groupBy({
    by: ['exerciseTypeId'],
    _count: { _all: true },
  });
}
