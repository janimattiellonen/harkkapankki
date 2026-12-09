import { db } from '~/utils/db.server';

/** Every exercise's id, name and category, sorted by name. */
export function queryExerciseSummaries() {
  return db.exercise.findMany({
    select: { id: true, name: true, exerciseTypeId: true },
    orderBy: { name: 'asc' },
  });
}
