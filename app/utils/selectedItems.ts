import type { SelectedItem } from '~/types';

type ItemIdentity = Pick<SelectedItem, 'sectionId' | 'itemValue' | 'exerciseId'>;

// Identifies an item within a session: an item with an exercise is that
// exercise in its section, and an item without one is its category in its
// section. A session can't hold two items with the same key (ADR-0011).
export function selectedItemKey(item: ItemIdentity): string {
  return item.exerciseId
    ? `${item.sectionId}:exercise:${item.exerciseId}`
    : `${item.sectionId}:category:${item.itemValue}`;
}
