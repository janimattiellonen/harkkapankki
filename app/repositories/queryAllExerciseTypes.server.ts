import { db } from '~/utils/db.server';

export function queryAllExerciseTypes(languages: string[]) {
  return db.exerciseType.findMany({
    select: {
      id: true,
      slug: true,
      parentId: true,
      translations: {
        where: { language: { in: languages } },
        select: { language: true, name: true },
      },
    },
  });
}
