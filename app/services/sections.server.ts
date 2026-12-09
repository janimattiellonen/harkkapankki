import { queryExerciseSummaries } from '~/repositories/queryExerciseSummaries.server';
import {
  querySectionsWithDetails,
  type SectionWithDetails,
} from '~/repositories/querySectionsWithDetails.server';
import { fetchExerciseTypeOptions } from '~/services/exerciseTypes.server';
import type { Section, PractiseLength } from '~/types';
import { expandSectionLinks, flattenExerciseTypeTree } from '~/utils/exerciseTypeTree';
import { getDefaultLocale } from '~/utils/locale.server';

export type SectionCategory = {
  id: string;
  name: string;
  // Depth below the linked category the section reaches it through
  depth: number;
  exercises: { id: string; name: string }[];
};

export type SectionWithCategories = SectionWithDetails & {
  // The categories the section covers: its links' whole branches, each once
  categories: SectionCategory[];
};

export type SectionsWithCategories = {
  sections: SectionWithCategories[];
  // Every category's name by id. An item's category may no longer be in its
  // section, so labels come from here, not from the section (ADR-0011).
  categoryNames: Record<string, string>;
};

/**
 * The sections with the categories they cover. The session form, the
 * generator, the hints and the coverage page all read sections through this.
 */
export async function fetchSectionsWithCategories(
  language: string = getDefaultLocale()
): Promise<SectionsWithCategories> {
  const [dbSections, tree, exercises] = await Promise.all([
    querySectionsWithDetails(language),
    fetchExerciseTypeOptions(language),
    queryExerciseSummaries(),
  ]);

  const exercisesByTypeId = new Map<string, { id: string; name: string }[]>();
  for (const exercise of exercises) {
    const list = exercisesByTypeId.get(exercise.exerciseTypeId) ?? [];
    list.push({ id: exercise.id, name: exercise.name });
    exercisesByTypeId.set(exercise.exerciseTypeId, list);
  }

  return {
    sections: dbSections.map(section => ({
      ...section,
      categories: expandSectionLinks(tree, section.linkedTypeIds).map(category => ({
        ...category,
        exercises: exercisesByTypeId.get(category.id) ?? [],
      })),
    })),
    categoryNames: Object.fromEntries(
      flattenExerciseTypeTree(tree).map(category => [category.id, category.name])
    ),
  };
}

export async function fetchSectionsForPractiseSession(
  language: string = getDefaultLocale()
): Promise<{ sections: Section[]; categoryNames: Record<string, string> }> {
  const { sections: dbSections, categoryNames } = await fetchSectionsWithCategories(language);

  const sections = dbSections.map(section => {
    // Build duration: either a single number or an object with 60/90 keys
    const durationMap = new Map<number, number>();

    section.durationConfigs.forEach(config => {
      durationMap.set(config.sessionLength, config.duration);
    });

    let duration: number | Record<PractiseLength, number>;

    // Check if we have different durations for 60 and 90
    const duration60 = durationMap.get(60);
    const duration90 = durationMap.get(90);

    if (duration60 !== undefined && duration90 !== undefined && duration60 !== duration90) {
      // Different durations - use object format
      duration = { 60: duration60, 90: duration90 };
    } else if (duration60 !== undefined && duration90 !== undefined && duration60 === duration90) {
      // Same duration for both - use single number
      duration = duration60;
    } else if (duration60 !== undefined) {
      // Only 60 min config - use it for both
      duration = duration60;
    } else if (duration90 !== undefined) {
      // Only 90 min config - use it for both
      duration = duration90;
    } else {
      // No configs at all - default to 0
      duration = 0;
    }

    return {
      id: section.id,
      name: section.name,
      duration,
      items: section.categories.map(category => ({
        value: category.id,
        label: category.name,
        depth: category.depth,
        ...(category.exercises.length > 0 && {
          exercises: category.exercises.map(ex => ({ value: ex.id, label: ex.name })),
        }),
      })),
    };
  });

  return { sections, categoryNames };
}
