import { db } from '~/utils/db.server';

/**
 * Deletes a category. Its translations and section links go with it; the
 * database refuses while subcategories, exercises or session items refer to
 * it (ON DELETE RESTRICT, ADR-0011).
 */
export function queryDeleteExerciseType(id: string) {
  return db.exerciseType.delete({ where: { id }, select: { id: true } });
}
