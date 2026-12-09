import * as stylex from '@stylexjs/stylex';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import { useState } from 'react';
import type { Section, SectionItem, PractiseLength, SelectedItem } from '~/types';
import { Button } from '~/components/Button';
import { indentExerciseTypeName } from '~/utils/exerciseTypeTree';
import { selectedItemKey } from '~/utils/selectedItems';
import { useTranslation } from 'react-i18next';

type PractiseSessionSectionProps = {
  section: Section;
  practiseLength: PractiseLength;
  selectedItems: SelectedItem[];
  // Every category's name by id. An item's category may no longer be in the
  // section, so its label can't come from the section's items.
  categoryNames: Record<string, string>;
  onAddItem: (item: SelectedItem) => void;
  onRemoveItem: (item: SelectedItem) => void;
};

// The second dropdown's value for an item without a specific exercise.
// Exercise IDs are UUIDs, so it can't clash with one.
const NO_EXERCISE = 'no-exercise';

export function PractiseSessionSection({
  section,
  practiseLength,
  selectedItems,
  categoryNames,
  onAddItem,
  onRemoveItem,
}: PractiseSessionSectionProps) {
  const { t } = useTranslation();
  const [selectedTypeValue, setSelectedTypeValue] = useState<string>('');
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('');

  // Get section duration based on practise length
  const duration =
    typeof section.duration === 'number' ? section.duration : section.duration[practiseLength];

  // A section holds each exercise once, and one item without an exercise per
  // category (ADR-0011).
  const selectedExerciseIds = new Set(selectedItems.map(item => item.exerciseId));
  const hasItemWithoutExercise = (typeValue: string) =>
    selectedItems.some(item => item.itemValue === typeValue && !item.exerciseId);
  const unselectedExercises = (item: SectionItem) =>
    (item.exercises ?? []).filter(ex => !selectedExerciseIds.has(ex.value));

  // A category stays available while it can still add an item without an
  // exercise or one of its own exercises.
  const availableTypes = section.items.filter(
    item => !hasItemWithoutExercise(item.value) || unselectedExercises(item).length > 0
  );

  // Find the currently selected exercise type
  const selectedType = section.items.find(i => i.value === selectedTypeValue);
  const hasExercises = selectedType?.exercises && selectedType.exercises.length > 0;
  const availableExercises = selectedType ? unselectedExercises(selectedType) : [];
  const canAddWithoutExercise = !!selectedType && !hasItemWithoutExercise(selectedType.value);
  const exerciseChoiceCount = availableExercises.length + (canAddWithoutExercise ? 1 : 0);

  const handleTypeChange = (value: string) => {
    setSelectedTypeValue(value);
    setSelectedExerciseId('');
  };

  const handleAdd = () => {
    if (!selectedType) {
      return;
    }

    const exercise = availableExercises.find(e => e.value === selectedExerciseId);
    if (exercise) {
      onAddItem({
        sectionId: section.id,
        itemValue: selectedType.value,
        exerciseId: exercise.value,
        exerciseLabel: exercise.label,
      });
    } else if (canAddWithoutExercise && (!hasExercises || selectedExerciseId === NO_EXERCISE)) {
      onAddItem({
        sectionId: section.id,
        itemValue: selectedType.value,
      });
    } else {
      return;
    }

    setSelectedExerciseId('');
    // Keep the category picked while it has choices left
    if (exerciseChoiceCount <= 1) {
      setSelectedTypeValue('');
    }
  };

  const canAdd = hasExercises ? !!selectedExerciseId : canAddWithoutExercise;

  // Build display label for selected items
  const getItemLabel = (item: SelectedItem): string => {
    const typeName = categoryNames[item.itemValue] ?? item.itemValue;
    if (item.exerciseLabel) {
      return `${typeName}: ${item.exerciseLabel}`;
    }
    return typeName;
  };

  return (
    <div {...stylex.props(styles.card)}>
      <div {...stylex.props(styles.header)}>
        <h3 {...stylex.props(styles.heading)}>{section.name}</h3>
        <span {...stylex.props(styles.durationBadge)}>{duration} min</span>
      </div>

      <div {...stylex.props(styles.selectorRow)}>
        <select
          value={selectedTypeValue}
          onChange={e => handleTypeChange(e.target.value)}
          {...stylex.props(styles.select)}
          disabled={availableTypes.length === 0}
        >
          <option value="">
            {availableTypes.length === 0
              ? t('sections.noItemsAvailable', 'No items available')
              : t('sections.selectItem', 'Select item...')}
          </option>
          {availableTypes.map(item => (
            <option key={item.value} value={item.value}>
              {indentExerciseTypeName({ name: item.label, depth: item.depth })}
            </option>
          ))}
        </select>

        {hasExercises && (
          <select
            value={selectedExerciseId}
            onChange={e => setSelectedExerciseId(e.target.value)}
            {...stylex.props(styles.select)}
            disabled={exerciseChoiceCount === 0}
          >
            <option value="">
              {exerciseChoiceCount === 0
                ? t('sections.noExercisesAvailable', 'No exercises available')
                : t('sections.selectExercise', 'Select exercise...')}
            </option>
            {canAddWithoutExercise && (
              <option value={NO_EXERCISE}>
                {t('sections.noSpecificExercise', 'No specific exercise')}
              </option>
            )}
            {availableExercises.map(ex => (
              <option key={ex.value} value={ex.value}>
                {ex.label}
              </option>
            ))}
          </select>
        )}

        <Button type="button" onClick={handleAdd} disabled={!canAdd}>
          {t('common.add', 'Add')}
        </Button>
      </div>

      {selectedItems.length > 0 && (
        <ul {...stylex.props(styles.itemList)}>
          {selectedItems.map(item => (
            <li key={selectedItemKey(item)} {...stylex.props(styles.item)}>
              <span {...stylex.props(styles.itemLabel)}>• {getItemLabel(item)}</span>
              <Button
                type="button"
                variant="icon"
                onClick={() => onRemoveItem(item)}
                aria-label={`Remove ${getItemLabel(item)}`}
                style={styles.removeButton}
              >
                ×
              </Button>
            </li>
          ))}
        </ul>
      )}

      {selectedItems.length === 0 && (
        <p {...stylex.props(styles.emptyText)}>
          {t('sections.noItemsSelected', 'No items selected')}
        </p>
      )}
    </div>
  );
}

const styles = stylex.create({
  card: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderDefault,
    backgroundColor: color.bgPrimary,
    padding: spacing.md,
    boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  },
  header: {
    marginBottom: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heading: {
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
    fontWeight: fontWeight.semibold,
  },
  durationBadge: {
    borderRadius: borderRadius.full,
    backgroundColor: color.accentBadgeBg,
    paddingInline: '12px',
    paddingBlock: '4px',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    color: color.accentBadgeText,
  },
  selectorRow: {
    marginBottom: '12px',
    display: 'flex',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  select: {
    flex: 1,
    minWidth: 0,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderDefault,
    paddingInline: '12px',
    paddingBlock: spacing.sm,
  },
  itemList: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.sm,
    listStyle: 'none',
    padding: 0,
    margin: 0,
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: borderRadius.md,
    backgroundColor: color.bgSecondary,
    paddingInline: '12px',
    paddingBlock: spacing.sm,
  },
  itemLabel: {
    color: color.textSecondary,
  },
  emptyText: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textFaint,
    fontStyle: 'italic',
  },
  removeButton: {
    color: {
      default: color.textDanger,
      ':hover': color.textDangerHover,
    },
    fontWeight: fontWeight.bold,
    fontSize: fontSize.lg,
  },
});
