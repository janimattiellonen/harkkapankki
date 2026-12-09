import { db } from '~/utils/db.server';

export async function queryExercisesByIds(ids: string[]) {
  return db.exercise.findMany({
    where: {
      id: {
        in: ids,
      },
    },
    select: {
      id: true,
      exerciseTypeId: true,
    },
  });
}
