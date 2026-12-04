import * as stylex from '@stylexjs/stylex';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import { focusRing } from '~/styles/focusRing';

type PracticeSession = {
  id: string;
  slug: string;
  name: string | null;
  description: string | null;
  sessionLength: number;
  createdAt: Date;
  _count: {
    sectionItems: number;
  };
  retrospective: { id: string } | null;
};

type PractiseSessionsListProps = {
  sessions: PracticeSession[];
};

export default function PractiseSessionsList({ sessions }: PractiseSessionsListProps) {
  const { t } = useTranslation();
  const formatDate = (dateString: Date | string, locale: string = 'fi-FI') => {
    return new Date(dateString).toLocaleDateString(locale);
  };

  return (
    <div {...stylex.props(styles.page)}>
      <div {...stylex.props(styles.header)}>
        <h1 {...stylex.props(styles.title)}>{t('sessions.title')}</h1>
        <Link
          to="/practise-sessions/new"
          {...stylex.props(styles.primaryLink, focusRing.ringOffset)}
        >
          {t('sessions.new')}
        </Link>
      </div>

      <div {...stylex.props(styles.banner)}>
        {t('sessions.standaloneBanner')}{' '}
        <Link to="/seasons" {...stylex.props(styles.bannerLink)}>
          {t('sessions.standaloneBannerLink')}
        </Link>
      </div>

      {sessions.length === 0 ? (
        <div {...stylex.props(styles.emptyCard)}>
          <svg
            {...stylex.props(styles.emptyIcon)}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
          <h3 {...stylex.props(styles.emptyTitle)}>{t('sessions.noSessionsYet')}</h3>
          <p {...stylex.props(styles.emptyHint)}>{t('sessions.getStarted')}</p>
          <div {...stylex.props(styles.emptyAction)}>
            <Link
              to="/practise-sessions/new"
              {...stylex.props(styles.primaryLinkSmall, focusRing.ringOffset)}
            >
              {t('sessions.create')}
            </Link>
          </div>
        </div>
      ) : (
        <div {...stylex.props(styles.grid)}>
          {sessions.map(session => (
            <Link key={session.id} to={session.slug} {...stylex.props(styles.sessionCard)}>
              <div {...stylex.props(styles.cardRow)}>
                <div {...stylex.props(styles.cardMain)}>
                  <h2 {...stylex.props(styles.sessionName)}>
                    <span>{session.name || t('sessions.untitledSession')}</span>
                    {session.retrospective ? (
                      <span
                        title={t('retrospective.hasRetro')}
                        aria-label={t('retrospective.hasRetro')}
                        {...stylex.props(styles.retroBadge)}
                      >
                        <svg
                          {...stylex.props(styles.iconSm)}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 12h6m-6 4h6M7 8h10M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z"
                          />
                        </svg>
                      </span>
                    ) : null}
                  </h2>
                  <p {...stylex.props(styles.dateText)}>{formatDate(session.createdAt)}</p>
                  {session.description && (
                    <p {...stylex.props(styles.description)}>{session.description}</p>
                  )}
                </div>
                <div {...stylex.props(styles.cardAside)}>
                  <div {...stylex.props(styles.metaRow)}>
                    <svg
                      {...stylex.props(styles.iconLg, styles.iconSpacer)}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    {session.sessionLength} {t('exercises.min')}
                  </div>
                  <div {...stylex.props(styles.metaRow)}>
                    <svg
                      {...stylex.props(styles.iconLg, styles.iconSpacer)}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                      />
                    </svg>
                    {session._count.sectionItems}{' '}
                    {session._count.sectionItems === 1 ? t('sessions.item') : t('sessions.items')}
                  </div>
                </div>
              </div>
            </Link>
          ))}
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
  banner: {
    marginBottom: spacing.lg,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.infoBorder,
    backgroundColor: color.infoBg,
    padding: spacing.md,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.infoText,
  },
  bannerLink: {
    fontWeight: fontWeight.semibold,
    textDecoration: 'underline',
    color: {
      default: 'inherit',
      ':hover': color.infoTextHover,
    },
  },
  emptyCard: {
    textAlign: 'center',
    paddingBlock: '3rem',
    backgroundColor: color.bgSecondary,
    borderRadius: borderRadius.lg,
  },
  emptyIcon: {
    marginInline: 'auto',
    height: '3rem',
    width: '3rem',
    color: color.iconMuted,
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
  sessionCard: {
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
  sessionName: {
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
    fontWeight: fontWeight.semibold,
    color: color.textAccent,
    display: 'flex',
    alignItems: 'center',
    gap: spacing.sm,
  },
  retroBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '1.5rem',
    height: '1.5rem',
    borderRadius: borderRadius.full,
    backgroundColor: color.successBadgeBg,
    color: color.successBadgeText,
  },
  iconSm: {
    width: '1rem',
    height: '1rem',
  },
  iconLg: {
    width: '1.25rem',
    height: '1.25rem',
  },
  iconSpacer: {
    marginRight: '4px',
  },
  dateText: {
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
    gap: spacing.sm,
  },
  metaRow: {
    display: 'flex',
    alignItems: 'center',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textFaint,
  },
});
