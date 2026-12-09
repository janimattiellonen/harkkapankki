import { describe, it, expect } from 'vitest';
import { practiceSessionItemsSchema } from '~/schemas/practiceSession';
import { parseData } from '~/utils/validation';

const parseItems = (selectedItems: unknown) =>
  parseData(practiceSessionItemsSchema, {
    selectedItems:
      typeof selectedItems === 'string' ? selectedItems : JSON.stringify(selectedItems),
  });

describe('practiceSessionItemsSchema', () => {
  it('parses items with and without an exercise', () => {
    const items = [
      { sectionId: 's1', itemValue: 'putting', exerciseId: 'e1', exerciseLabel: 'Circle' },
      { sectionId: 's1', itemValue: 'putting' },
      { sectionId: 's2', itemValue: 'backhand' },
    ];

    const result = parseItems(items);

    expect(result).toEqual({ success: true, data: { selectedItems: items } });
  });

  it('accepts an empty list', () => {
    expect(parseItems([])).toEqual({ success: true, data: { selectedItems: [] } });
  });

  it('allows the same exercise in different sections', () => {
    const result = parseItems([
      { sectionId: 's1', itemValue: 'putting', exerciseId: 'e1' },
      { sectionId: 's2', itemValue: 'putting', exerciseId: 'e1' },
    ]);

    expect(result.success).toBe(true);
  });

  it('allows an item without an exercise for the same category in different sections', () => {
    const result = parseItems([
      { sectionId: 's1', itemValue: 'putting' },
      { sectionId: 's2', itemValue: 'putting' },
    ]);

    expect(result.success).toBe(true);
  });

  it('rejects the same exercise twice in a section', () => {
    const result = parseItems([
      { sectionId: 's1', itemValue: 'putting', exerciseId: 'e1' },
      { sectionId: 's1', itemValue: 'backhand', exerciseId: 'e1' },
    ]);

    expect(result).toEqual({
      success: false,
      errors: { 'selectedItems.1': 'The same exercise is in a section twice' },
    });
  });

  it('rejects two items without an exercise for the same category in a section', () => {
    const result = parseItems([
      { sectionId: 's1', itemValue: 'putting' },
      { sectionId: 's1', itemValue: 'putting', exerciseId: 'e1' },
      { sectionId: 's1', itemValue: 'putting' },
    ]);

    expect(result).toEqual({
      success: false,
      errors: {
        'selectedItems.2': 'A section has two items without an exercise for the same category',
      },
    });
  });

  it.each([
    ['invalid JSON', '[{'],
    ['an empty string', ''],
    ['an object instead of a list', { sectionId: 's1', itemValue: 'putting' }],
    ['a list of strings', ['putting']],
    ['an item without a section', [{ itemValue: 'putting' }]],
    ['an item with an empty category', [{ sectionId: 's1', itemValue: '' }]],
    ['an exercise ID that is not a string', [{ sectionId: 's1', itemValue: 'p', exerciseId: 7 }]],
    ['an empty exercise ID', [{ sectionId: 's1', itemValue: 'putting', exerciseId: '' }]],
  ])('rejects %s', (_, selectedItems) => {
    expect(parseItems(selectedItems).success).toBe(false);
  });

  it('rejects a missing field', () => {
    expect(parseData(practiceSessionItemsSchema, { selectedItems: null }).success).toBe(false);
  });
});
