import * as stylex from '@stylexjs/stylex';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import { useState } from 'react';
import type { Section, PractiseLength, SelectedItem } from '~/types';
import { Button } from '~/components/Button';
import { useTranslation } from 'react-i18next';

type PractiseSessionSectionProps = {
  section: Section;
  practiseLength: PractiseLength;
  selectedItems: SelectedItem[];
  onAddItem: (item: SelectedItem) => void;
  onRemoveItem: (itemValue: string, exerciseId?: string) => void;
};

export function PractiseSessionSection({
  section,
  practiseLength,
  selectedItems,
  onAddItem,
  onRemoveItem,
}: PractiseSessionSectionProps) {
  const { t } = useTranslation();
  const [selectedTypeValue, setSelectedTypeValue] = useState<string>('');
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('');

  // Get section duration based on practise length
  const duration =
    typeof section.duration === 'number' ? section.duration : section.duration[practiseLength];

  // Find the currently selected exercise type
  const selectedType = section.items.find(i => i.value === selectedTypeValue);
  const hasExercises = selectedType?.exercises && selectedType.exercises.length > 0;

  // Get available exercise types (exclude already selected for types without exercises)
  const availableTypes = section.items.filter(item => {
    if (item.exercises && item.exercises.length > 0) {
      // Types with exercises: always show if there are unselected exercises
      const selectedExerciseIds = selectedItems
        .filter(sel => sel.itemValue === item.value && sel.exerciseId)
        .map(sel => sel.exerciseId);
      return item.exercises.some(ex => !selectedExerciseIds.includes(ex.value));
    }
    // Types without exercises: hide if already selected
    return !selectedItems.some(sel => sel.itemValue === item.value);
  });

  // Get available exercises for selected type (exclude already selected)
  const availableExercises = hasExercises
    ? selectedType.exercises!.filter(ex => !selectedItems.some(sel => sel.exerciseId === ex.value))
    : [];

  const handleTypeChange = (value: string) => {
    setSelectedTypeValue(value);
    setSelectedExerciseId('');
  };

  const handleAdd = () => {
    if (!selectedTypeValue) {
      return;
    }

    if (hasExercises) {
      if (!selectedExerciseId) {
        return;
      }
      const exercise = selectedType!.exercises!.find(e => e.value === selectedExerciseId);
      if (exercise) {
        onAddItem({
          sectionId: section.id,
          itemValue: selectedTypeValue,
          exerciseId: exercise.value,
          exerciseLabel: exercise.label,
        });
        setSelectedExerciseId('');
        // Check if there are remaining exercises for this type
        const remainingAfterAdd = availableExercises.filter(ex => ex.value !== selectedExerciseId);
        if (remainingAfterAdd.length === 0) {
          setSelectedTypeValue('');
        }
      }
    } else {
      onAddItem({
        sectionId: section.id,
        itemValue: selectedTypeValue,
      });
      setSelectedTypeValue('');
    }
  };

  const canAdd = hasExercises ? !!selectedExerciseId : !!selectedTypeValue;

  // Build display label for selected items
  const getItemLabel = (item: SelectedItem): string => {
    const type = section.items.find(i => i.value === item.itemValue);
    const typeName = type?.label || item.itemValue;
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
              {item.label}
            </option>
          ))}
        </select>

        {hasExercises && (
          <select
            value={selectedExerciseId}
            onChange={e => setSelectedExerciseId(e.target.value)}
            {...stylex.props(styles.select)}
            disabled={availableExercises.length === 0}
          >
            <option value="">
              {availableExercises.length === 0
                ? t('sections.noExercisesAvailable', 'No exercises available')
                : t('sections.selectExercise', 'Select exercise...')}
            </option>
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
          {selectedItems.map((item, index) => (
            <li
              key={`${item.itemValue}-${item.exerciseId || index}`}
              {...stylex.props(styles.item)}
            >
              <span {...stylex.props(styles.itemLabel)}>• {getItemLabel(item)}</span>
              <Button
                type="button"
                variant="icon"
                onClick={() => onRemoveItem(item.itemValue, item.exerciseId)}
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
