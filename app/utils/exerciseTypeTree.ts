import type { ExerciseTypeOption } from '~/types';

// The category tree has no depth limit (ADR-0011). These helpers build it,
// and its paths and branches, from one flat list of categories.

export type ExerciseTypeNode = {
  id: string;
  slug: string;
  parentId: string | null;
  // The name to display, with any translation fallback already applied
  name: string;
};

export type FlatExerciseTypeOption = {
  id: string;
  name: string;
  depth: number;
};

export type BranchSelection = 'all' | 'some' | 'none';

/**
 * Nests the categories under their parents, sorted alphabetically by name at
 * every level.
 */
export function buildExerciseTypeTree(
  nodes: ExerciseTypeNode[],
  locale: string
): ExerciseTypeOption[] {
  const childrenByParentId = new Map<string | null, ExerciseTypeNode[]>();
  for (const node of nodes) {
    const siblings = childrenByParentId.get(node.parentId) ?? [];
    siblings.push(node);
    childrenByParentId.set(node.parentId, siblings);
  }

  const buildLevel = (parentId: string | null): ExerciseTypeOption[] =>
    [...(childrenByParentId.get(parentId) ?? [])]
      .sort((a, b) => a.name.localeCompare(b.name, locale))
      .map(node => ({
        id: node.id,
        name: node.name,
        slug: node.slug,
        children: buildLevel(node.id),
      }));

  return buildLevel(null);
}

/**
 * Maps each category id to its full path, such as "Tekniikka / Heittäminen /
 * Rystyheitto", at any depth.
 */
export function buildExerciseTypePaths(nodes: ExerciseTypeNode[]): Map<string, string> {
  const nodesById = new Map(nodes.map(node => [node.id, node]));

  return new Map(
    nodes.map(node => {
      const names: string[] = [];
      const visited = new Set<string>();
      let current: ExerciseTypeNode | undefined = node;

      // The visited set stops a parent cycle from looping forever.
      while (current && !visited.has(current.id)) {
        visited.add(current.id);
        names.unshift(current.name);
        current = current.parentId ? nodesById.get(current.parentId) : undefined;
      }

      return [node.id, names.join(' / ')];
    })
  );
}

/** Lists every category in tree order, with its depth for indenting. */
export function flattenExerciseTypeTree(
  tree: ExerciseTypeOption[],
  depth = 0
): FlatExerciseTypeOption[] {
  return tree.flatMap(type => [
    { id: type.id, name: type.name, depth },
    ...flattenExerciseTypeTree(type.children ?? [], depth + 1),
  ]);
}

/**
 * The top-most of the given categories, in tree order: those with no ancestor
 * among them. They cover the same categories as all of the given ones, so
 * this is a section's minimal set of links (ADR-0011). Unknown ids are dropped.
 */
export function getTopmostCategories(
  tree: ExerciseTypeOption[],
  ids: string[]
): ExerciseTypeOption[] {
  const idSet = new Set(ids);
  const collect = (level: ExerciseTypeOption[]): ExerciseTypeOption[] =>
    level.flatMap(type => (idSet.has(type.id) ? [type] : collect(type.children ?? [])));

  return collect(tree);
}

/**
 * The categories a section covers: each linked category with its whole branch
 * (ADR-0011), in tree order. A category reached through two links is listed
 * once. Depth counts from the linked category, so a linked subcategory isn't
 * indented.
 */
export function expandSectionLinks(
  tree: ExerciseTypeOption[],
  linkedIds: string[]
): FlatExerciseTypeOption[] {
  return flattenExerciseTypeTree(getTopmostCategories(tree, linkedIds));
}

/**
 * Ticks or unticks a category in a section's links and returns the minimal
 * set. Ticking a category drops the links below it, since it now covers them,
 * so unticking it later never brings those links back (ADR-0011).
 */
export function toggleSectionLink({
  tree,
  linkedIds,
  id,
}: {
  tree: ExerciseTypeOption[];
  linkedIds: string[];
  id: string;
}): string[] {
  if (linkedIds.includes(id)) {
    return linkedIds.filter(linkedId => linkedId !== id);
  }

  return getTopmostCategories(tree, [...linkedIds, id]).map(type => type.id);
}

/**
 * The name of a category in a flat list, indented by its depth. A select
 * can't nest option groups, so the depth is shown in the text. Plain spaces
 * would collapse, so the indent is non-breaking spaces.
 */
export function indentExerciseTypeName({
  name,
  depth,
}: Pick<FlatExerciseTypeOption, 'name' | 'depth'>): string {
  if (depth === 0) {
    return name;
  }

  return `${'\u00A0'.repeat((depth - 1) * 4)}↳ ${name}`;
}

/** Returns the ids of a category and all its descendants. */
export function getBranchIds(tree: ExerciseTypeOption[], id: string): string[] {
  for (const type of tree) {
    if (type.id === id) {
      return flattenExerciseTypeTree([type]).map(flat => flat.id);
    }

    const branchIds = getBranchIds(type.children ?? [], id);
    if (branchIds.length > 0) {
      return branchIds;
    }
  }

  return [];
}

/** Tells how much of a branch is selected. */
export function getBranchSelection(selectedIds: string[], branchIds: string[]): BranchSelection {
  const selectedCount = branchIds.filter(id => selectedIds.includes(id)).length;

  if (selectedCount === 0) {
    return 'none';
  }

  return selectedCount === branchIds.length ? 'all' : 'some';
}

/**
 * Deselects the whole branch if all of it is selected, and otherwise selects
 * all of it.
 */
export function toggleBranch(selectedIds: string[], branchIds: string[]): string[] {
  if (getBranchSelection(selectedIds, branchIds) === 'all') {
    return selectedIds.filter(id => !branchIds.includes(id));
  }

  return [...selectedIds, ...branchIds.filter(id => !selectedIds.includes(id))];
}
