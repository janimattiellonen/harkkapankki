import { describe, it, expect } from 'vitest';
import {
  buildExerciseTypePaths,
  buildExerciseTypeTree,
  expandSectionLinks,
  flattenExerciseTypeTree,
  getBranchIds,
  getBranchSelection,
  getTopmostCategories,
  toggleSectionLink,
  indentExerciseTypeName,
  toggleBranch,
  type ExerciseTypeNode,
} from '~/utils/exerciseTypeTree';

// Tekniikka > Heittäminen > Rystyheitto > Pitkä > Hyper is five levels deep.
const nodes: ExerciseTypeNode[] = [
  { id: 'technique', slug: 'technique', parentId: null, name: 'Tekniikka' },
  { id: 'putting', slug: 'putting', parentId: 'technique', name: 'Puttaaminen' },
  { id: 'driving', slug: 'driving', parentId: 'technique', name: 'Heittäminen' },
  { id: 'backhand', slug: 'backhand', parentId: 'driving', name: 'Rystyheitto' },
  { id: 'long', slug: 'long', parentId: 'backhand', name: 'Pitkä' },
  { id: 'hyzer', slug: 'hyzer', parentId: 'long', name: 'Hyzer' },
  { id: 'closing', slug: 'closing', parentId: null, name: 'Lopetus' },
  { id: 'intro', slug: 'introduction', parentId: null, name: 'Alku' },
  { id: 'ob', slug: 'ob-rules', parentId: 'intro', name: 'OB-säännöt' },
  { id: 'order', slug: 'throwing-order', parentId: 'intro', name: 'Heittojärjestys' },
];

describe('buildExerciseTypeTree', () => {
  it('nests categories at any depth', () => {
    const tree = buildExerciseTypeTree(nodes, 'fi');
    const technique = tree.find(type => type.id === 'technique');
    const driving = technique?.children?.find(type => type.id === 'driving');
    const backhand = driving?.children?.find(type => type.id === 'backhand');
    const long = backhand?.children?.find(type => type.id === 'long');

    expect(long?.children?.map(type => type.id)).toEqual(['hyzer']);
  });

  it('sorts every level alphabetically by name, not by slug', () => {
    const tree = buildExerciseTypeTree(nodes, 'fi');

    expect(tree.map(type => type.name)).toEqual(['Alku', 'Lopetus', 'Tekniikka']);
    expect(tree[0].children?.map(type => type.name)).toEqual(['Heittojärjestys', 'OB-säännöt']);
    expect(tree[2].children?.map(type => type.name)).toEqual(['Heittäminen', 'Puttaaminen']);
  });

  it('sorts with the given locale', () => {
    const swedishOrder = [
      { id: 'a', slug: 'a', parentId: null, name: 'Ö' },
      { id: 'b', slug: 'b', parentId: null, name: 'Z' },
    ];

    // Finnish sorts Ö after Z, as the last letter of the alphabet.
    expect(buildExerciseTypeTree(swedishOrder, 'fi').map(type => type.name)).toEqual(['Z', 'Ö']);
  });

  it('gives leaves an empty list of children', () => {
    const tree = buildExerciseTypeTree(nodes, 'fi');

    expect(tree.find(type => type.id === 'closing')?.children).toEqual([]);
  });
});

describe('buildExerciseTypePaths', () => {
  it('builds the path at depth 4 and deeper', () => {
    const paths = buildExerciseTypePaths(nodes);

    expect(paths.get('long')).toBe('Tekniikka / Heittäminen / Rystyheitto / Pitkä');
    expect(paths.get('hyzer')).toBe('Tekniikka / Heittäminen / Rystyheitto / Pitkä / Hyzer');
  });

  it('gives a top-level category its own name', () => {
    expect(buildExerciseTypePaths(nodes).get('closing')).toBe('Lopetus');
  });

  it('stops at a parent cycle instead of looping forever', () => {
    const cycle = [
      { id: 'a', slug: 'a', parentId: 'b', name: 'A' },
      { id: 'b', slug: 'b', parentId: 'a', name: 'B' },
    ];

    expect(buildExerciseTypePaths(cycle).get('a')).toBe('B / A');
  });
});

describe('flattenExerciseTypeTree', () => {
  it('lists every category in tree order with its depth', () => {
    const flat = flattenExerciseTypeTree(buildExerciseTypeTree(nodes, 'fi'));

    expect(flat.map(({ id, depth }) => [id, depth])).toEqual([
      ['intro', 0],
      ['order', 1],
      ['ob', 1],
      ['closing', 0],
      ['technique', 0],
      ['driving', 1],
      ['backhand', 2],
      ['long', 3],
      ['hyzer', 4],
      ['putting', 1],
    ]);
  });
});

describe('indentExerciseTypeName', () => {
  it('leaves a top-level category as it is', () => {
    expect(indentExerciseTypeName({ name: 'Tekniikka', depth: 0 })).toBe('Tekniikka');
  });

  it('marks a subcategory and indents it with non-breaking spaces by depth', () => {
    expect(indentExerciseTypeName({ name: 'Heittäminen', depth: 1 })).toBe('↳ Heittäminen');
    expect(indentExerciseTypeName({ name: 'Pitkä', depth: 3 })).toBe(
      '\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0↳ Pitkä'
    );
  });
});

describe('getBranchIds', () => {
  const tree = buildExerciseTypeTree(nodes, 'fi');

  it('returns the category and all its descendants', () => {
    expect(getBranchIds(tree, 'driving').sort()).toEqual(['backhand', 'driving', 'hyzer', 'long']);
  });

  it('returns only the category itself for a leaf', () => {
    expect(getBranchIds(tree, 'putting')).toEqual(['putting']);
  });

  it('returns nothing for an unknown category', () => {
    expect(getBranchIds(tree, 'missing')).toEqual([]);
  });
});

describe('getBranchSelection', () => {
  const branch = ['driving', 'backhand', 'long'];

  it('is "all" when every category in the branch is selected', () => {
    expect(getBranchSelection(['putting', ...branch], branch)).toBe('all');
  });

  it('is "some" when only part of the branch is selected', () => {
    expect(getBranchSelection(['long'], branch)).toBe('some');
  });

  it('is "none" when nothing in the branch is selected', () => {
    expect(getBranchSelection(['putting'], branch)).toBe('none');
  });
});

describe('toggleBranch', () => {
  it('selects the whole branch when part of it is selected', () => {
    expect(toggleBranch(['backhand', 'putting'], ['driving', 'backhand', 'long'])).toEqual([
      'backhand',
      'putting',
      'driving',
      'long',
    ]);
  });

  it('deselects the whole branch when all of it is selected', () => {
    expect(
      toggleBranch(['driving', 'backhand', 'long', 'putting'], ['driving', 'backhand', 'long'])
    ).toEqual(['putting']);
  });
});

describe('getTopmostCategories', () => {
  const tree = buildExerciseTypeTree(nodes, 'fi');
  const topmostIds = (ids: string[]) => getTopmostCategories(tree, ids).map(type => type.id);

  it('drops a category whose ancestor is also given', () => {
    // Alku's child links became redundant once Alku itself was linked (#67).
    expect(topmostIds(['ob', 'intro', 'order'])).toEqual(['intro']);
  });

  it('drops a descendant several levels below a given ancestor', () => {
    expect(topmostIds(['hyzer', 'technique'])).toEqual(['technique']);
  });

  it('keeps unrelated categories, in tree order', () => {
    expect(topmostIds(['putting', 'long', 'backhand'])).toEqual(['backhand', 'putting']);
  });

  it('drops unknown ids', () => {
    expect(topmostIds(['missing', 'closing'])).toEqual(['closing']);
  });
});

describe('expandSectionLinks', () => {
  const tree = buildExerciseTypeTree(nodes, 'fi');
  const expand = (ids: string[]) =>
    expandSectionLinks(tree, ids).map(({ id, depth }) => [id, depth]);

  it('covers every descendant of a linked parent, at any depth', () => {
    expect(expand(['technique'])).toEqual([
      ['technique', 0],
      ['driving', 1],
      ['backhand', 2],
      ['long', 3],
      ['hyzer', 4],
      ['putting', 1],
    ]);
  });

  it('lists a category once when two links reach it', () => {
    expect(expand(['technique', 'backhand', 'hyzer'])).toEqual(expand(['technique']));
  });

  it('counts depth from a linked subcategory', () => {
    expect(expand(['backhand'])).toEqual([
      ['backhand', 0],
      ['long', 1],
      ['hyzer', 2],
    ]);
  });

  it('lists separate branches in tree order, whatever the link order', () => {
    expect(expand(['closing', 'intro'])).toEqual([
      ['intro', 0],
      ['order', 1],
      ['ob', 1],
      ['closing', 0],
    ]);
  });

  it('covers nothing when nothing is linked', () => {
    expect(expand([])).toEqual([]);
  });
});

describe('toggleSectionLink', () => {
  const tree = buildExerciseTypeTree(nodes, 'fi');

  it('ticks a category, keeping the links in tree order', () => {
    expect(toggleSectionLink({ tree, linkedIds: ['putting'], id: 'closing' })).toEqual([
      'closing',
      'putting',
    ]);
  });

  it('unticks a ticked category', () => {
    expect(toggleSectionLink({ tree, linkedIds: ['closing', 'putting'], id: 'putting' })).toEqual([
      'closing',
    ]);
  });

  it('drops the links below a category when it is ticked', () => {
    expect(
      toggleSectionLink({ tree, linkedIds: ['backhand', 'putting', 'closing'], id: 'technique' })
    ).toEqual(['closing', 'technique']);
  });

  it("doesn't bring the dropped links back when the category is unticked", () => {
    const ticked = toggleSectionLink({ tree, linkedIds: ['backhand', 'putting'], id: 'technique' });

    expect(toggleSectionLink({ tree, linkedIds: ticked, id: 'technique' })).toEqual([]);
  });
});
