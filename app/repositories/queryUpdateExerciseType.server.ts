import { db } from '~/utils/db.server';

export type UpdateExerciseTypeData = {
  id: string;
  parentId: string | null;
  // The names to store, by language
  translations: { language: string; name: string }[];
  // Languages whose translation is removed, so the name falls back to Finnish
  removedLanguages: string[];
};

/**
 * Moves and renames a category. The slug never changes (ADR-0011). Prisma
 * runs the nested writes in one transaction.
 */
export function queryUpdateExerciseType({
  id,
  parentId,
  translations,
  removedLanguages,
}: UpdateExerciseTypeData) {
  return db.exerciseType.update({
    where: { id },
    data: {
      parentId,
      translations: {
        deleteMany: { language: { in: removedLanguages } },
        upsert: translations.map(({ language, name }) => ({
          where: { exerciseTypeId_language: { exerciseTypeId: id, language } },
          create: { language, name },
          update: { name },
        })),
      },
    },
    select: { id: true, slug: true },
  });
}
