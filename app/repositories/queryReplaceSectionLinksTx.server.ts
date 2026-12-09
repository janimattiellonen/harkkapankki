import type { Prisma } from '@prisma/client';

/** Makes the given categories the section's links, and nothing else. */
export async function queryReplaceSectionLinksTx(
  tx: Prisma.TransactionClient,
  sectionId: string,
  exerciseTypeIds: string[]
) {
  await tx.sectionExerciseType.deleteMany({
    where: { sectionId, exerciseTypeId: { notIn: exerciseTypeIds } },
  });
  await tx.sectionExerciseType.createMany({
    data: exerciseTypeIds.map(exerciseTypeId => ({ sectionId, exerciseTypeId })),
    skipDuplicates: true,
  });
}
