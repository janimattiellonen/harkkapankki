import { db } from '~/utils/db.server';

export type CreateExerciseTypeData = {
  slug: string;
  parentId: string | null;
  translations: { language: string; name: string }[];
};

/** Creates a category and its translations in one statement. */
export function queryCreateExerciseType({ slug, parentId, translations }: CreateExerciseTypeData) {
  return db.exerciseType.create({
    data: { slug, parentId, translations: { create: translations } },
    select: { id: true, slug: true },
  });
}
