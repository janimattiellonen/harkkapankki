import { queryAllExerciseTypes } from '~/repositories/queryAllExerciseTypes.server';
import type { ExerciseTypeOption } from '~/types';
import { getDefaultLocale } from '~/utils/locale.server';
import {
  buildExerciseTypePaths,
  buildExerciseTypeTree,
  type ExerciseTypeNode,
} from '~/utils/exerciseTypeTree';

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
