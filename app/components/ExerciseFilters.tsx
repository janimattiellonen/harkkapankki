import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '~/components/Button';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import type { ExerciseTypeOption } from '~/types';

type ExerciseFiltersProps = {
  exerciseTypes: ExerciseTypeOption[];
  searchTerm: string;
  selectedTypeIds: string[];
  onSearchChange: (term: string) => void;
  onTypeToggle: (typeId: string, isParent: boolean) => void;
  onClearFilters: () => void;
  isParentSelected: (parentId: string) => boolean;
  isParentIndeterminate: (parentId: string) => boolean;
  hasActiveFilters: boolean;
};

export function ExerciseFilters({
  exerciseTypes,
  searchTerm,
  selectedTypeIds,
  onSearchChange,
  onTypeToggle,
  onClearFilters,
  isParentSelected,
  isParentIndeterminate,
  hasActiveFilters,
}: ExerciseFiltersProps) {
  const { t } = useTranslation();
  const showSearchWarning = searchTerm.length > 0 && searchTerm.length < 3;
  const searchInputRef = useRef<HTMLInputElement>(null);
  const wasFocusedRef = useRef(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  useEffect(() => {
    const handleFocusIn = () => {
      wasFocusedRef.current = document.activeElement === searchInputRef.current;
    };

    document.addEventListener('focusin', handleFocusIn);
    return () => document.removeEventListener('focusin', handleFocusIn);
  }, []);

  useEffect(() => {
    if (wasFocusedRef.current && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  });

  return (
    <div {...stylex.props(styles.card)}>
      <div {...stylex.props(styles.header)}>
        <h2 {...stylex.props(styles.heading)}>{t('exercises.filterTitle')}</h2>
        {hasActiveFilters && (
          <Button type="button" variant="ghost" onClick={onClearFilters}>
            {t('exercises.clearFilters')}
          </Button>
        )}
      </div>

      <div {...stylex.props(styles.body)}>
        <div>
          <label htmlFor="search" {...stylex.props(styles.fieldLabel)}>
            {t('exercises.searchByTitle')}
          </label>
          <div {...stylex.props(styles.relative)}>
            <input
              ref={searchInputRef}
              type="text"
              id="search"
              value={searchTerm}
              onChange={e => onSearchChange(e.target.value)}
              onFocus={() => {
                wasFocusedRef.current = true;
              }}
              onBlur={() => {
                wasFocusedRef.current = false;
              }}
              placeholder={t('exercises.searchPlaceholder')}
              {...stylex.props(styles.input)}
            />
          </div>
          {showSearchWarning && (
            <p {...stylex.props(styles.warning)}>{t('exercises.searchWarning')}</p>
          )}
        </div>

        <Button
          type="button"
          variant="ghost"
          style={styles.toggleButton}
          onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
        >
          {showAdvancedFilters ? t('exercises.lessFilters') : t('exercises.moreFilters')}
        </Button>

        <div
          {...stylex.props(
            styles.collapse,
            showAdvancedFilters ? styles.expanded : styles.collapsed
          )}
        >
          <div {...stylex.props(styles.fieldLabel)}>{t('exercises.exerciseTypes')}</div>
          <div {...stylex.props(styles.typeGrid)}>
            {exerciseTypes.map(type => (
              <div key={type.id}>
                <label {...stylex.props(styles.typeRow)}>
                  <input
                    type="checkbox"
                    checked={isParentSelected(type.id)}
                    ref={input => {
                      if (input) {
                        input.indeterminate = isParentIndeterminate(type.id);
                      }
                    }}
                    onChange={() => onTypeToggle(type.id, true)}
                    {...stylex.props(styles.checkbox)}
                  />
                  <span {...stylex.props(styles.typeNameParent)}>{type.name}</span>
                </label>

                {type.children && type.children.length > 0 && (
                  <div {...stylex.props(styles.children)}>
                    {type.children.map(child => (
                      <label key={child.id} {...stylex.props(styles.typeRow)}>
                        <input
                          type="checkbox"
                          checked={selectedTypeIds.includes(child.id)}
                          onChange={() => onTypeToggle(child.id, false)}
                          {...stylex.props(styles.checkbox)}
                        />
                        <span {...stylex.props(styles.typeNameChild)}>↳ {child.name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = stylex.create({
  card: {
    backgroundColor: color.bgPrimary,
    borderRadius: borderRadius.lg,
    boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  heading: {
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
    fontWeight: fontWeight.semibold,
    color: color.textPrimary,
  },
  body: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.md,
  },
  // Keep the button content-width inside the column flex container.
  toggleButton: {
    alignSelf: 'flex-start',
  },
  fieldLabel: {
    display: 'block',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    color: color.textSecondary,
    marginBottom: spacing.sm,
  },
  relative: {
    position: 'relative',
  },
  input: {
    display: 'block',
    width: '100%',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: {
      default: color.borderDefault,
      ':focus': color.accentBorder,
    },
    boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    paddingInline: '12px',
    paddingBlock: spacing.sm,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    outlineStyle: 'none',
    outlineWidth: {
      default: 0,
      ':focus': 0,
    },
  },
  warning: {
    marginTop: '4px',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textWarning,
  },
  collapse: {
    overflow: 'hidden',
    transitionProperty: 'max-height, opacity',
    transitionDuration: '300ms',
    transitionTimingFunction: 'ease-in-out',
  },
  expanded: {
    maxHeight: '1000px',
    opacity: 1,
  },
  collapsed: {
    maxHeight: 0,
    opacity: 0,
  },
  typeGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: spacing.md,
  },
  typeRow: {
    display: 'flex',
    alignItems: 'center',
    cursor: 'pointer',
    backgroundColor: {
      default: 'transparent',
      ':hover': color.bgSecondary,
    },
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  checkbox: {
    height: '1rem',
    width: '1rem',
    accentColor: color.accentBorder,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderDefault,
  },
  typeNameParent: {
    marginLeft: spacing.sm,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textPrimary,
  },
  typeNameChild: {
    marginLeft: spacing.sm,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textSecondary,
  },
  children: {
    marginLeft: spacing.lg,
    marginTop: '4px',
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.sm,
  },
});
