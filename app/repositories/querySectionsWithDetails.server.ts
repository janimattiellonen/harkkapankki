import { db } from '~/utils/db.server';

export type SectionWithDetails = {
  id: string;
  slug: string;
  order: number;
  name: string;
  description: string | null;
  durationConfigs: { sessionLength: number; duration: number }[];
  // The categories linked to the section. Each link covers its whole branch.
  linkedTypeIds: string[];
};

export async function querySectionsWithDetails(
  language: string = 'en'
): Promise<SectionWithDetails[]> {
  const sections = await db.section.findMany({
    orderBy: { order: 'asc' },
    include: {
      translations: {
        where: { language },
        select: { name: true, description: true },
      },
      durationConfigs: {
        select: { sessionLength: true, duration: true },
        orderBy: { sessionLength: 'asc' },
      },
      exerciseTypeLinks: {
        select: { exerciseTypeId: true },
      },
    },
  });

  return sections.map(section => ({
    id: section.id,
    slug: section.slug,
    order: section.order,
    name: section.translations[0]?.name || section.slug,
    description: section.translations[0]?.description || null,
    durationConfigs: section.durationConfigs,
    linkedTypeIds: section.exerciseTypeLinks.map(link => link.exerciseTypeId),
  }));
}
