import { Prisma } from '@prisma/client';
import { queryAllExerciseTypes } from '~/repositories/queryAllExerciseTypes.server';
import { queryCreateExerciseType } from '~/repositories/queryCreateExerciseType.server';
import { queryDeleteExerciseType } from '~/repositories/queryDeleteExerciseType.server';
import { queryExerciseCountsByType } from '~/repositories/queryExerciseCountsByType.server';
import { queryExerciseTypeBySlug } from '~/repositories/queryExerciseTypeBySlug.server';
import { queryExerciseTypesBySlugPrefix } from '~/repositories/queryExerciseTypesBySlugPrefix.server';
import { queryExerciseTypeUsage } from '~/repositories/queryExerciseTypeUsage.server';
import { querySectionsWithDetails } from '~/repositories/querySectionsWithDetails.server';
import { queryUpdateExerciseType } from '~/repositories/queryUpdateExerciseType.server';
import type { ExerciseTypeOption } from '~/types';
import { getDefaultLocale } from '~/utils/locale.server';
import {
  buildExerciseTypePaths,
  buildExerciseTypeTree,
  flattenExerciseTypeTree,
  getBranchIds,
  type ExerciseTypeNode,
  type FlatExerciseTypeOption,
} from '~/utils/exerciseTypeTree';
import { makeUniqueSlug, slugify } from '~/utils/slugify';

// Every category has a Finnish name, so it is shown when a translation is missing.
const FALLBACK_LANGUAGE = 'fi';

async function fetchExerciseTypeNodes(language: string): Promise<ExerciseTypeNode[]> {
  const types = await queryAllExerciseTypes([language, FALLBACK_LANGUAGE]);

  return types.map(type => {
    const nameIn = (lang: string) => type.translations.find(t => t.language === lang)?.name;

    return {
      id: type.id,
      slug: type.slug,
      parentId: type.parentId,
      name: nameIn(language) ?? nameIn(FALLBACK_LANGUAGE) ?? type.slug,
    };
  });
}

/** The whole category tree, sorted alphabetically at every level. */
export async function fetchExerciseTypeOptions(
  language: string = getDefaultLocale()
): Promise<ExerciseTypeOption[]> {
  return buildExerciseTypeTree(await fetchExerciseTypeNodes(language), language);
}

/** Each category's full path, such as "Tekniikka / Heittäminen", by category id. */
export async function fetchExerciseTypePaths(
  language: string = getDefaultLocale()
): Promise<Map<string, string>> {
  return buildExerciseTypePaths(await fetchExerciseTypeNodes(language));
}

// The category editor: create, rename, move and delete categories (ADR-0011).

// The slug base when the Finnish name has no letters or digits to build one from
const FALLBACK_SLUG = 'exercise-type';

export const UNKNOWN_PARENT_MESSAGE =
  'The parent you picked no longer exists. Reload the page and try again.';
export const PARENT_IN_OWN_BRANCH_MESSAGE =
  "An exercise type can't be moved under itself or one of its subtypes.";

/** The picked parent doesn't exist, or would put the category inside its own branch. */
export class InvalidParentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidParentError';
  }
}

/** The database refused the delete: something still refers to the category. */
export class ExerciseTypeInUseError extends Error {
  constructor(id: string) {
    super(`Exercise type ${id} is still in use`);
    this.name = 'ExerciseTypeInUseError';
  }
}

export type ExerciseTypeInput = {
  nameFi: string;
  // Optional: without it, the Finnish name is shown in English too
  nameEn?: string;
  // null for a top-level category
  parentId: string | null;
};

export type ExerciseTypeListItem = {
  id: string;
  slug: string;
  name: string;
  // Exercises stored on this category itself, not on its subcategories
  exerciseCount: number;
  children: ExerciseTypeListItem[];
};

export type ExerciseTypeUsage = {
  // These three block a delete
  subtypes: number;
  exercises: number;
  // Session items, including items without an exercise
  sessionItems: number;
  // Sections that link the category; the links are removed with it
  sections: string[];
};

export type ExerciseTypeEditor = {
  exerciseType: {
    id: string;
    slug: string;
    nameFi: string;
    nameEn: string;
    parentId: string | null;
  };
  // Every category except this one and its descendants, in tree order
  parentOptions: FlatExerciseTypeOption[];
  usage: ExerciseTypeUsage;
};

/** The whole tree with each category's slug and exercise count, for the list page. */
export async function fetchExerciseTypeList(
  language: string = getDefaultLocale()
): Promise<ExerciseTypeListItem[]> {
  const [tree, counts] = await Promise.all([
    fetchExerciseTypeOptions(language),
    queryExerciseCountsByType(),
  ]);
  const countById = new Map(counts.map(count => [count.exerciseTypeId, count._count._all]));

  const withCounts = (level: ExerciseTypeOption[]): ExerciseTypeListItem[] =>
    level.map(type => ({
      id: type.id,
      slug: type.slug,
      name: type.name,
      exerciseCount: countById.get(type.id) ?? 0,
      children: withCounts(type.children ?? []),
    }));

  return withCounts(tree);
}

/** Every category in tree order, for the parent picker of a new category. */
export async function fetchExerciseTypeParentOptions(
  language: string = getDefaultLocale()
): Promise<FlatExerciseTypeOption[]> {
  return flattenExerciseTypeTree(await fetchExerciseTypeOptions(language));
}

/** A category with its names, its possible parents and what refers to it. */
export async function fetchExerciseTypeEditor(
  slug: string,
  language: string = getDefaultLocale()
): Promise<ExerciseTypeEditor | null> {
  const exerciseType = await queryExerciseTypeBySlug(slug);
  if (!exerciseType) {
    return null;
  }

  const [tree, counts, sections] = await Promise.all([
    fetchExerciseTypeOptions(language),
    queryExerciseTypeUsage(exerciseType.id),
    querySectionsWithDetails(language),
  ]);
  const nameIn = (lang: string) =>
    exerciseType.translations.find(translation => translation.language === lang)?.name ?? '';
  const ownBranchIds = new Set(getBranchIds(tree, exerciseType.id));

  return {
    exerciseType: {
      id: exerciseType.id,
      slug: exerciseType.slug,
      nameFi: nameIn('fi'),
      nameEn: nameIn('en'),
      parentId: exerciseType.parentId,
    },
    parentOptions: flattenExerciseTypeTree(tree).filter(option => !ownBranchIds.has(option.id)),
    usage: {
      subtypes: counts?._count.children ?? 0,
      exercises: counts?._count.exercises ?? 0,
      sessionItems: counts?._count.sessionItems ?? 0,
      sections: sections
        .filter(section => section.linkedTypeIds.includes(exerciseType.id))
        .map(section => section.name),
    },
  };
}

/**
 * Creates a category. Its slug is made once from the Finnish name and never
 * changes; its id is a random UUID (ADR-0011). The slug is picked before the
 * insert; one coach edits at a time, so two creates of the same name racing
 * into the unique slug constraint is an accepted window.
 */
export async function createExerciseType(input: ExerciseTypeInput): Promise<{ slug: string }> {
  await assertValidParent({ id: null, parentId: input.parentId });

  const baseSlug = slugify(input.nameFi) || FALLBACK_SLUG;
  const existingSlugs = await queryExerciseTypesBySlugPrefix(baseSlug);
  const slug = makeUniqueSlug(
    baseSlug,
    existingSlugs.map(existing => existing.slug)
  );

  return queryCreateExerciseType({
    slug,
    parentId: input.parentId,
    translations: toTranslations(input),
  });
}

/**
 * Renames and moves a category. The slug and the id stay. Sections follow a
 * move on their own, since a link covers its whole branch (ADR-0011).
 */
export async function updateExerciseType(id: string, input: ExerciseTypeInput): Promise<void> {
  await assertValidParent({ id, parentId: input.parentId });

  await queryUpdateExerciseType({
    id,
    parentId: input.parentId,
    translations: toTranslations(input),
    removedLanguages: input.nameEn ? [] : ['en'],
  });
}

/**
 * Deletes a category that nothing refers to. Subcategories, exercises and
 * session items block it through ON DELETE RESTRICT, so the database makes
 * the check and no concurrent write can slip in between (ADR-0011).
 */
export async function deleteExerciseType(id: string): Promise<void> {
  try {
    await queryDeleteExerciseType(id);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
      throw new ExerciseTypeInUseError(id);
    }
    throw error;
  }
}

function toTranslations({ nameFi, nameEn }: ExerciseTypeInput) {
  return [
    { language: FALLBACK_LANGUAGE, name: nameFi },
    ...(nameEn ? [{ language: 'en', name: nameEn }] : []),
  ];
}

/**
 * Throws unless the parent exists and lies outside the category's own branch,
 * so no move can make a cycle. The tree is read before the write; one coach
 * edits at a time, so two moves racing into a cycle is an accepted window.
 */
async function assertValidParent({ id, parentId }: { id: string | null; parentId: string | null }) {
  if (parentId === null) {
    return;
  }

  const tree = await fetchExerciseTypeOptions();
  if (!flattenExerciseTypeTree(tree).some(option => option.id === parentId)) {
    throw new InvalidParentError(UNKNOWN_PARENT_MESSAGE);
  }
  if (id !== null && getBranchIds(tree, id).includes(parentId)) {
    throw new InvalidParentError(PARENT_IN_OWN_BRANCH_MESSAGE);
  }
}
