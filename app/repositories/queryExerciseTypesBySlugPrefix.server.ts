import { db } from '~/utils/db.server';

export function queryExerciseTypesBySlugPrefix(prefix: string) {
  return db.exerciseType.findMany({
    where: { slug: { startsWith: prefix } },
    select: { slug: true },
  });
}
