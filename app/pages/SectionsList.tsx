import * as stylex from '@stylexjs/stylex';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import { focusRing } from '~/styles/focusRing';

type SectionsListItem = {
  id: string;
  slug: string;
  name: string;
  linkedCategories: { id: string; name: string }[];
  categoryCount: number;
};

type SectionsListProps = {
  sections: SectionsListItem[];
};

export default function SectionsList({ sections }: SectionsListProps) {
  const { t } = useTranslation();

  return (
    <div {...stylex.props(styles.page)}>
      <h1 {...stylex.props(styles.title)}>{t('sectionEditor.title')}</h1>
      <p {...stylex.props(styles.intro)}>{t('sectionEditor.intro')}</p>

      <div {...stylex.props(styles.grid)}>
        {sections.map(section => (
          <div key={section.id} {...stylex.props(styles.card)}>
            <div {...stylex.props(styles.cardMain)}>
              <h2 {...stylex.props(styles.sectionName)}>{section.name}</h2>
              <p {...stylex.props(styles.linked)}>
                {section.linkedCategories.length > 0
                  ? section.linkedCategories.map(category => category.name).join(', ')
                  : t('sectionEditor.noLinkedTypes')}
              </p>
              <p {...stylex.props(styles.count)}>
                {t('sectionEditor.coversCount', { count: section.categoryCount })}
              </p>
            </div>
            <Link
              to={`/sections/${section.slug}/edit`}
              aria-label={t('sectionEditor.editSection', { section: section.name })}
              {...stylex.props(styles.editLink, focusRing.ringOffset)}
            >
              {t('common.edit')}
            </Link>
          </div>
        ))}
      </div>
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
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight['2xl'],
    fontWeight: fontWeight.bold,
  },
  intro: {
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
    color: color.textSecondary,
  },
  grid: {
    display: 'grid',
    gap: spacing.md,
  },
  card: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderLight,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  cardMain: {
    flex: 1,
    minWidth: 0,
  },
  sectionName: {
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
    fontWeight: fontWeight.semibold,
    color: color.textAccent,
  },
  linked: {
    marginTop: '4px',
    color: color.textPrimary,
  },
  count: {
    marginTop: '4px',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textSecondary,
  },
  editLink: {
    display: 'inline-flex',
    alignItems: 'center',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderDefault,
    paddingInline: spacing.md,
    paddingBlock: spacing.sm,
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
