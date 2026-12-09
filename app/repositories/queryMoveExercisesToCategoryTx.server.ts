import type { Prisma } from '@prisma/client';

// The one place that changes an exercise's category: a single edit now, bulk
// moves later. The exercises' session items move with them, so an item's
// category always equals its exercise's (ADR-0011). Run it in the caller's
// transaction, so the exercises and their items change together or not at all.
export async function queryMoveExercisesToCategoryTx(
  tx: Prisma.TransactionClient,
  exerciseIds: string[],
  exerciseTypeId: string
): Promise<void> {
  await tx.exercise.updateMany({
    where: { id: { in: exerciseIds }, exerciseTypeId: { not: exerciseTypeId } },
    data: { exerciseTypeId },
  });

  await tx.practiceSessionSectionItem.updateMany({
    where: { exerciseId: { in: exerciseIds }, exerciseTypeId: { not: exerciseTypeId } },
    data: { exerciseTypeId },
  });
}
