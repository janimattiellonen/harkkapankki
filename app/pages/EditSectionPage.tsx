import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { Form, Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '~/components/Button';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import type { ExerciseTypeOption } from '~/types';
import { toggleSectionLink } from '~/utils/exerciseTypeTree';

type EditSectionPageProps = {
  section: { id: string; slug: string; name: string };
  tree: ExerciseTypeOption[];
  // The section's minimal set of links
  linkedIds: string[];
  serverErrors?: Record<string, string>;
};

export default function EditSectionPage({
  section,
  tree,
  linkedIds: initialLinkedIds,
  serverErrors,
}: EditSectionPageProps) {
  const { t } = useTranslation();
  const [linkedIds, setLinkedIds] = useState<string[]>(initialLinkedIds);
  const serverError = serverErrors && Object.values(serverErrors)[0];

  const handleToggle = (id: string) => {
    setLinkedIds(current => toggleSectionLink({ tree, linkedIds: current, id }));
  };

  return (
    <div {...stylex.props(styles.page)}>
      <h1 {...stylex.props(styles.title)}>
        {t('sectionEditor.editTitle', { section: section.name })}
      </h1>
      <p {...stylex.props(styles.intro)}>{t('sectionEditor.editIntro')}</p>

      <Form method="post">
        {serverError && (
          <p role="alert" {...stylex.props(styles.error)}>
            {serverError}
          </p>
        )}

        <fieldset {...stylex.props(styles.fieldset)}>
          <legend {...stylex.props(styles.legend)}>{t('sectionEditor.linkedTypes')}</legend>
          <div {...stylex.props(styles.tree)}>
            {tree.map(type => (
              <CategoryCheckbox
                key={type.id}
                type={type}
                linkedIds={linkedIds}
                coveredBy={null}
                onToggle={handleToggle}
              />
            ))}
          </div>
        </fieldset>

        <div {...stylex.props(styles.actions)}>
          <Link to="/sections" {...stylex.props(styles.cancel)}>
            {t('common.cancel')}
          </Link>
          <Button type="submit">{t('common.save')}</Button>
        </div>
      </Form>
    </div>
  );
}

type CategoryCheckboxProps = {
  type: ExerciseTypeOption;
  linkedIds: string[];
  // The name of the ticked ancestor that already covers this category
  coveredBy: string | null;
  onToggle: (id: string) => void;
};

// One category and, nested under it, its subcategories at any depth. A
// category covered by a ticked ancestor is checked and disabled, so it isn't
// posted and only the minimal set is saved (ADR-0011).
function CategoryCheckbox({ type, linkedIds, coveredBy, onToggle }: CategoryCheckboxProps) {
  const { t } = useTranslation();
  const isLinked = linkedIds.includes(type.id);
  const children = type.children ?? [];
  const childCoveredBy = coveredBy ?? (isLinked ? type.name : null);

  return (
    <div>
      <label {...stylex.props(styles.row, coveredBy !== null && styles.rowCovered)}>
        {coveredBy !== null ? (
          <input type="checkbox" checked disabled {...stylex.props(styles.checkbox)} />
        ) : (
          <input
            type="checkbox"
            name="categoryIds"
            value={type.id}
            checked={isLinked}
            onChange={() => onToggle(type.id)}
            {...stylex.props(styles.checkbox)}
          />
        )}
        <span {...stylex.props(styles.name)}>{type.name}</span>
        {coveredBy !== null && (
          <span {...stylex.props(styles.includedVia)}>
            {t('sectionEditor.includedVia', { type: coveredBy })}
          </span>
        )}
      </label>

      {children.length > 0 && (
        <div {...stylex.props(styles.children)}>
          {children.map(child => (
            <CategoryCheckbox
              key={child.id}
              type={child}
              linkedIds={linkedIds}
              coveredBy={childCoveredBy}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}
    </div>
  );
}

const styles = stylex.create({
  page: {
    marginInline: 'auto',
    maxWidth: '56rem',
    padding: spacing.lg,
  },
  title: {
    fontSize: fontSize['3xl'],
    lineHeight: lineHeight['3xl'],
    fontWeight: fontWeight.bold,
  },
  intro: {
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
    color: color.textSecondary,
  },
  error: {
    marginBottom: spacing.md,
    color: color.textDanger,
  },
  fieldset: {
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderLight,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  legend: {
    paddingInline: spacing.sm,
    fontWeight: fontWeight.semibold,
  },
  tree: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    cursor: 'pointer',
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    backgroundColor: {
      default: 'transparent',
      ':hover': color.bgSecondary,
    },
  },
  rowCovered: {
    cursor: 'default',
  },
  checkbox: {
    height: '1rem',
    width: '1rem',
    accentColor: color.accentBorder,
  },
  name: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textPrimary,
  },
  includedVia: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textSecondary,
    fontStyle: 'italic',
  },
  children: {
    marginLeft: spacing.lg,
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  actions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
  },
  cancel: {
    display: 'inline-flex',
    alignItems: 'center',
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderDefault,
    paddingInline: spacing.md,
    paddingBlock: spacing.sm,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    backgroundColor: {
      default: 'transparent',
      ':hover': color.bgSecondary,
    },
    textDecoration: 'none',
  },
});
