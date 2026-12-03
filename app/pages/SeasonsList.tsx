import * as stylex from '@stylexjs/stylex';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import { focusRing } from '~/styles/focusRing';

type SeasonListItem = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  startDate: Date | string | null;
  endDate: Date | string | null;
  createdAt: Date | string;
  _count: {
    practiceSessions: number;
  };
};

type SeasonsListProps = {
  seasons: SeasonListItem[];
};

export default function SeasonsList({ seasons }: SeasonsListProps) {
  const { t } = useTranslation();
  const formatDate = (value: Date | string, locale: string = 'fi-FI') =>
    new Date(value).toLocaleDateString(locale);

  return (
    <div {...stylex.props(styles.page)}>
      <div {...stylex.props(styles.header)}>
        <h1 {...stylex.props(styles.title)}>{t('seasons.title')}</h1>
        <Link to="/seasons/new" {...stylex.props(styles.primaryLink, focusRing.ringOffset)}>
          {t('seasons.new')}
        </Link>
      </div>

      {seasons.length === 0 ? (
        <div {...stylex.props(styles.emptyCard)}>
          <h3 {...stylex.props(styles.emptyTitle)}>{t('seasons.noSeasonsYet')}</h3>
          <p {...stylex.props(styles.emptyHint)}>{t('seasons.getStarted')}</p>
          <div {...stylex.props(styles.emptyAction)}>
            <Link
              to="/seasons/new"
              {...stylex.props(styles.primaryLinkSmall, focusRing.ringOffset)}
            >
              {t('seasons.create')}
            </Link>
          </div>
        </div>
      ) : (
        <div {...stylex.props(styles.grid)}>
          {seasons.map(season => {
            const range =
              season.startDate && season.endDate
                ? `${formatDate(season.startDate)} – ${formatDate(season.endDate)}`
                : season.startDate
                  ? `${t('seasons.from')} ${formatDate(season.startDate)}`
                  : season.endDate
                    ? `${t('seasons.until')} ${formatDate(season.endDate)}`
                    : null;

            return (
              <Link key={season.id} to={season.slug} {...stylex.props(styles.seasonCard)}>
                <div {...stylex.props(styles.cardRow)}>
                  <div {...stylex.props(styles.cardMain)}>
                    <h2 {...stylex.props(styles.seasonName)}>{season.name}</h2>
                    {range && <p {...stylex.props(styles.range)}>{range}</p>}
                    {season.description && (
                      <p {...stylex.props(styles.description)}>{season.description}</p>
                    )}
                  </div>
                  <div {...stylex.props(styles.cardAside)}>
                    <div {...stylex.props(styles.sessionCount)}>
                      {season._count.practiceSessions}{' '}
                      {season._count.practiceSessions === 1
                        ? t('seasons.session')
                        : t('seasons.sessions')}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

const styles = stylex.create({
  page: {
    padding: spacing.lg,
  },
  header: {
    marginBottom: spacing.lg,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight['2xl'],
    fontWeight: fontWeight.bold,
  },
  primaryLink: {
    paddingInline: spacing.md,
    paddingBlock: spacing.sm,
    backgroundColor: {
      default: color.buttonPrimaryBg,
      ':hover': color.buttonPrimaryBgHover,
    },
    color: color.buttonPrimaryColor,
    borderRadius: borderRadius.md,
    textDecoration: 'none',
  },
  primaryLinkSmall: {
    display: 'inline-flex',
    alignItems: 'center',
    paddingInline: spacing.md,
    paddingBlock: spacing.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: 'transparent',
    boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    borderRadius: borderRadius.md,
    color: color.buttonPrimaryColor,
    backgroundColor: {
      default: color.buttonPrimaryBg,
      ':hover': color.buttonPrimaryBgHover,
    },
    textDecoration: 'none',
  },
  emptyCard: {
    textAlign: 'center',
    paddingBlock: '3rem',
    backgroundColor: color.bgSecondary,
    borderRadius: borderRadius.lg,
  },
  emptyTitle: {
    marginTop: spacing.sm,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    color: color.textPrimary,
  },
  emptyHint: {
    marginTop: '4px',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textFaint,
  },
  emptyAction: {
    marginTop: spacing.lg,
  },
  grid: {
    display: 'grid',
    gap: spacing.md,
  },
  seasonCard: {
    display: 'block',
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: {
      default: color.borderLight,
      ':hover': color.accentBorder,
    },
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    boxShadow: {
      default: '0 0 transparent',
      ':hover': '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    },
    transitionProperty: 'border-color, box-shadow',
    transitionDuration: '150ms',
    textDecoration: 'none',
    color: 'inherit',
  },
  cardRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardMain: {
    flex: 1,
    minWidth: 0,
  },
  seasonName: {
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
    fontWeight: fontWeight.semibold,
    color: color.textAccent,
  },
  range: {
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    color: color.textFaint,
    marginTop: '4px',
  },
  description: {
    color: color.textMuted,
    marginTop: spacing.sm,
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  },
  cardAside: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    marginLeft: spacing.md,
    flexShrink: 0,
  },
  sessionCount: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textFaint,
  },
});
