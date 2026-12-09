import type { PrismaClient } from '@prisma/client';
import { createHash } from 'crypto';

// The starter set fills an empty database with the categories, sections,
// section durations and section links the app needs to work (ADR-0010).
// It never changes a database that already has a category or a section:
// real content is edited in the app and kept safe with `npm run db:backup`.

// Generate a deterministic, UUID-shaped ID from a slug, so a seeded category
// always gets the same ID. It is a SHA-1 of the namespace string plus the
// slug, not an RFC 4122 v5 UUID (ADR-0011).
function generateDeterministicUUID(slug: string): string {
  // Use a namespace UUID for this project
  const namespace = '6ba7b810-9dad-11d1-80b4-00c04fd430c8'; // DNS namespace UUID

  // Create SHA-1 hash of namespace + slug
  const hash = createHash('sha1')
    .update(namespace + slug)
    .digest('hex');

  // Lay it out like a UUID v5 (xxxxxxxx-xxxx-5xxx-yxxx-xxxxxxxxxxxx)
  return [
    hash.substring(0, 8),
    hash.substring(8, 12),
    '5' + hash.substring(13, 16), // Version 5
    ((parseInt(hash.substring(16, 18), 16) & 0x3f) | 0x80).toString(16) + hash.substring(18, 20), // Variant bits
    hash.substring(20, 32),
  ].join('-');
}

type Translations = {
  fi: string;
  en: string;
};

export type StarterSet = {
  // A parent must come before its children.
  exerciseTypes: {
    slug: string;
    parentSlug?: string;
    translations: Translations;
  }[];
  // Sections are numbered in this order.
  sections: {
    slug: string;
    translations: Translations;
    // Minutes of the section in a 60 and a 90 minute session
    durations: Record<60 | 90, number>;
    exerciseTypeSlugs: string[];
  }[];
};

export const starterSet: StarterSet = {
  exerciseTypes: [
    // Main categories
    { slug: 'technique', translations: { fi: 'Tekniikka', en: 'Technique' } },
    {
      slug: 'supplementary',
      translations: { fi: 'Oheisharjoitteet', en: 'Supplementary exercises' },
    },
    {
      slug: 'games',
      translations: { fi: 'Pelit, leikit ja haasteet', en: 'Games, plays and challenges' },
    },

    // Technique subcategories
    {
      slug: 'backhand',
      parentSlug: 'technique',
      translations: { fi: 'Rystyheitto', en: 'Backhand' },
    },
    {
      slug: 'sidearm',
      parentSlug: 'technique',
      translations: { fi: 'Kämmenheitto', en: 'Sidearm' },
    },
    {
      slug: 'putting',
      parentSlug: 'technique',
      translations: { fi: 'Puttaaminen', en: 'Putting' },
    },
    {
      slug: 'driving',
      parentSlug: 'technique',
      translations: { fi: 'Heittäminen', en: 'Driving' },
    },

    // Supplementary subcategories
    {
      slug: 'motor-skills',
      parentSlug: 'supplementary',
      translations: { fi: 'Motoriikkaharjoitteet', en: 'Motor skills exercises' },
    },
    {
      slug: 'strength',
      parentSlug: 'supplementary',
      translations: { fi: 'Voimaharjoitteet', en: 'Strength training exercises' },
    },
    {
      slug: 'warm-up',
      parentSlug: 'supplementary',
      translations: { fi: 'Alkulämmittely', en: 'Warm-up exercises' },
    },
    {
      slug: 'muscle-condition',
      parentSlug: 'supplementary',
      translations: { fi: 'Lihaskunto', en: 'Muscle condition' },
    },

    // Games subcategories
    {
      slug: 'throwing-games',
      parentSlug: 'games',
      translations: { fi: 'Heittopelit', en: 'Throwing games' },
    },
    {
      slug: 'warm-up-games',
      parentSlug: 'games',
      translations: { fi: 'Lämmittelypelit', en: 'Warm-up games' },
    },
    {
      slug: 'putting-games',
      parentSlug: 'games',
      translations: { fi: 'Puttipelit', en: 'Putting games' },
    },

    // Practice session specific types
    { slug: 'introduction', translations: { fi: 'Alku', en: 'Introduction' } },
    {
      slug: 'throwing-order',
      parentSlug: 'introduction',
      translations: { fi: 'Heittojärjestys', en: 'Throwing order' },
    },
    {
      slug: 'ob-rules',
      parentSlug: 'introduction',
      translations: { fi: 'OB-säännöt', en: 'OB rules' },
    },
    { slug: 'closing', translations: { fi: 'Lopetus', en: 'Closing' } },
  ],

  sections: [
    {
      slug: 'introduction',
      translations: { fi: 'Alku', en: 'Introduction' },
      durations: { 60: 5, 90: 5 },
      exerciseTypeSlugs: ['introduction', 'throwing-order', 'ob-rules'],
    },
    {
      slug: 'warm-up',
      translations: { fi: 'Alkulämmittely', en: 'Warm-up' },
      durations: { 60: 10, 90: 20 },
      exerciseTypeSlugs: ['warm-up', 'motor-skills', 'muscle-condition', 'strength'],
    },
    {
      slug: 'games',
      translations: { fi: 'Pelit, leikit ja haasteet', en: 'Games, plays and challenges' },
      durations: { 60: 5, 90: 10 },
      exerciseTypeSlugs: ['throwing-games', 'warm-up-games', 'putting-games'],
    },
    {
      slug: 'technique',
      translations: { fi: 'Tekniikka', en: 'Technique' },
      durations: { 60: 35, 90: 50 },
      exerciseTypeSlugs: ['putting', 'driving', 'backhand', 'sidearm'],
    },
    {
      slug: 'closing',
      translations: { fi: 'Lopetus', en: 'Closing' },
      durations: { 60: 5, 90: 5 },
      exerciseTypeSlugs: ['closing'],
    },
  ],
};

export type SeedResult =
  | { seeded: true }
  | { seeded: false; exerciseTypeCount: number; sectionCount: number };

function translationRows({ fi, en }: Translations) {
  return [
    { language: 'fi', name: fi },
    { language: 'en', name: en },
  ];
}

/**
 * Writes the starter set into an empty database. If any category or section
 * exists, it writes nothing. All writes run in one transaction, so a failure
 * leaves the database as it was.
 */
export async function seedStarterSet(
  db: PrismaClient,
  data: StarterSet = starterSet
): Promise<SeedResult> {
  return db.$transaction(
    async tx => {
      const exerciseTypeCount = await tx.exerciseType.count();
      const sectionCount = await tx.section.count();
      if (exerciseTypeCount > 0 || sectionCount > 0) {
        return { seeded: false, exerciseTypeCount, sectionCount };
      }

      const exerciseTypeIds = new Map(
        data.exerciseTypes.map(type => [type.slug, generateDeterministicUUID(type.slug)])
      );
      const exerciseTypeId = (slug: string) => {
        const id = exerciseTypeIds.get(slug);
        if (!id) {
          throw new Error(`The starter set has no category with the slug "${slug}"`);
        }
        return id;
      };

      for (const type of data.exerciseTypes) {
        await tx.exerciseType.create({
          data: {
            id: exerciseTypeId(type.slug),
            slug: type.slug,
            parentId: type.parentSlug ? exerciseTypeId(type.parentSlug) : undefined,
            translations: { create: translationRows(type.translations) },
          },
        });
      }

      for (const [index, section] of data.sections.entries()) {
        await tx.section.create({
          data: {
            slug: section.slug,
            order: index + 1,
            translations: { create: translationRows(section.translations) },
            durationConfigs: {
              create: Object.entries(section.durations).map(([sessionLength, duration]) => ({
                sessionLength: Number(sessionLength),
                duration,
              })),
            },
            exerciseTypeLinks: {
              create: section.exerciseTypeSlugs.map(slug => ({
                exerciseTypeId: exerciseTypeId(slug),
              })),
            },
          },
        });
      }

      return { seeded: true };
    },
    { timeout: 30_000 }
  );
}
