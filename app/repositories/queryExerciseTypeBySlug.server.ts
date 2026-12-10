import { db } from '~/utils/db.server';

/** A category with its names in every language, for the category editor. */
export function queryExerciseTypeBySlug(slug: string) {
  return db.exerciseType.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      parentId: true,
      translations: { select: { language: true, name: true } },
    },
  });
}
