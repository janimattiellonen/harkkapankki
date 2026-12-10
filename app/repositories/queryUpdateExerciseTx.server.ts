import type { Exercise, Prisma } from '@prisma/client';

// Changes everything but the category, which only queryMoveExercisesToCategoryTx changes.
export type UpdateExerciseData = {
  slug?: string;
  name: string;
  description?: string | null;
  content: string;
  image?: string | null;
  youtubeVideo?: string | null;
  duration: number | null;
};

export function queryUpdateExerciseTx(
  tx: Prisma.TransactionClient,
  id: string,
  data: UpdateExerciseData
): Promise<Exercise> {
  return tx.exercise.update({
    where: { id },
    data,
  });
}
