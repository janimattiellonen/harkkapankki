import * as stylex from '@stylexjs/stylex';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import { focusRing } from '~/styles/focusRing';

type ExerciseTypeListItem = {
  id: string;
  slug: string;
  name: string;
  exerciseCount: number;
  children: ExerciseTypeListItem[];
};

type ExerciseTypesListProps = {
  exerciseTypes: ExerciseTypeListItem[];
};

export default function ExerciseTypesList({ exerciseTypes }: ExerciseTypesListProps) {
  const { t } = useTranslation();

  return (
    <div {...stylex.props(styles.page)}>
      <div {...stylex.props(styles.header)}>
        <h1 {...stylex.props(styles.title)}>{t('exerciseTypeEditor.title')}</h1>
        <Link to="/exercise-types/new" {...stylex.props(styles.primaryLink, focusRing.ringOffset)}>
          {t('exerciseTypeEditor.newType')}
        </Link>
      </div>
      <p {...stylex.props(styles.intro)}>{t('exerciseTypeEditor.intro')}</p>

      {exerciseTypes.length === 0 ? (
        <p {...stylex.props(styles.empty)}>{t('exerciseTypeEditor.noTypes')}</p>
      ) : (
        <ul {...stylex.props(styles.tree)}>
          {exerciseTypes.map(type => (
            <ExerciseTypeRow key={type.id} type={type} />
          ))}
        </ul>
      )}
    </div>
  );
}

// One category and, nested under it, its subcategories at any depth.
function ExerciseTypeRow({ type }: { type: ExerciseTypeListItem }) {
  const { t } = useTranslation();

  return (
    <li>
      <div {...stylex.props(styles.row)}>
        <div {...stylex.props(styles.rowMain)}>
          <span {...stylex.props(styles.name)}>{type.name}</span>
          <span {...stylex.props(styles.slug)}>{type.slug}</span>
          <span {...stylex.props(styles.count)}>
            {t('exerciseTypeEditor.exerciseCount', { count: type.exerciseCount })}
          </span>
        </div>
        <div {...stylex.props(styles.rowActions)}>
          <Link
            to={`/exercise-types/new?parent=${encodeURIComponent(type.id)}`}
            aria-label={t('exerciseTypeEditor.addSubtypeTo', { type: type.name })}
            {...stylex.props(styles.secondaryLink, focusRing.ringOffset)}
          >
            {t('exerciseTypeEditor.addSubtype')}
          </Link>
          <Link
            to={`/exercise-types/${type.slug}/edit`}
            aria-label={t('exerciseTypeEditor.editType', { type: type.name })}
            {...stylex.props(styles.secondaryLink, focusRing.ringOffset)}
          >
            {t('common.edit')}
          </Link>
        </div>
      </div>

      {type.children.length > 0 && (
        <ul {...stylex.props(styles.tree, styles.children)}>
          {type.children.map(child => (
            <ExerciseTypeRow key={child.id} type={child} />
          ))}
        </ul>
      )}
    </li>
  );
}

const styles = stylex.create({
  page: {
    marginInline: 'auto',
    maxWidth: '56rem',
    padding: spacing.lg,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  title: {
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight['2xl'],
    fontWeight: fontWeight.bold,
  },
  intro: {
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
    color: color.textSecondary,
  },
  empty: {
    color: color.textSecondary,
  },
  tree: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    listStyle: 'none',
    margin: 0,
    padding: 0,
  },
  children: {
    marginTop: '4px',
    marginLeft: spacing.lg,
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderLight,
    borderRadius: borderRadius.md,
    paddingInline: spacing.md,
    paddingBlock: spacing.sm,
  },
  rowMain: {
    display: 'flex',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    columnGap: spacing.md,
    rowGap: '2px',
    minWidth: 0,
  },
  name: {
    fontWeight: fontWeight.semibold,
    color: color.textPrimary,
  },
  slug: {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textSecondary,
  },
  count: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textSecondary,
  },
  rowActions: {
    display: 'flex',
    gap: spacing.sm,
  },
  primaryLink: {
    display: 'inline-flex',
    alignItems: 'center',
    paddingInline: spacing.md,
    paddingBlock: spacing.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: 'transparent',
    borderRadius: borderRadius.md,
    boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    color: color.buttonPrimaryColor,
    backgroundColor: {
      default: color.buttonPrimaryBg,
      ':hover': color.buttonPrimaryBgHover,
    },
    textDecoration: 'none',
  },
  secondaryLink: {
    display: 'inline-flex',
    alignItems: 'center',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderDefault,
    paddingInline: '12px',
    paddingBlock: '4px',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    color: color.textPrimary,
    backgroundColor: {
      default: 'transparent',
      ':hover': color.bgSecondary,
    },
    textDecoration: 'none',
  },
});
