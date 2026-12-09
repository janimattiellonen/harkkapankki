import { db } from '~/utils/db.server';

/**
 * Counts what refers to a category and blocks deleting it: its
 * subcategories, exercises and session items, including items without an
 * exercise (ADR-0011). Null when the category doesn't exist.
 */
export function queryExerciseTypeUsage(id: string) {
  return db.exerciseType.findUnique({
    where: { id },
    select: {
      _count: { select: { children: true, exercises: true, sessionItems: true } },
    },
  });
}
