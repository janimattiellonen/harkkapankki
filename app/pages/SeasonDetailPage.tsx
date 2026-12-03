import * as stylex from '@stylexjs/stylex';
import { Form, Link, useNavigation, useSearchParams } from 'react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '~/components/Button';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import { focusRing } from '~/styles/focusRing';
import type { SeasonHints } from '~/services/seasonHints.server';

type SeasonPracticeSession = {
  id: string;
  slug: string;
  name: string | null;
  scheduledAt: Date | string | null;
  sessionLength: number;
};

type SeasonDetailData = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  startDate: Date | string | null;
  endDate: Date | string | null;
  defaultDayOfWeek: number | null;
  defaultStartTime: string | null;
  defaultDurationMin: number | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  practiceSessions: SeasonPracticeSession[];
};

type SeasonDetailPageProps = {
  season: SeasonDetailData;
  hints: SeasonHints | null;
};

export default function SeasonDetailPage({ season, hints }: SeasonDetailPageProps) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const [searchParams] = useSearchParams();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const warningCount = Number(searchParams.get('warnings') ?? '0');
  const totalHints = hints
    ? hints.staleTypes.length + hints.recentRepeats.length + hints.lowDiversitySections.length
    : 0;
  const isDeleting = navigation.state !== 'idle' && navigation.formData?.get('intent') === 'delete';

  const formatDate = (value: Date | string | null) =>
    value ? new Date(value).toLocaleDateString('fi-FI') : '—';

  const dayOfWeekLabel =
    season.defaultDayOfWeek !== null ? t(`seasons.weekdays.${season.defaultDayOfWeek}`) : '—';

  return (
    <div {...stylex.props(styles.page)}>
      <div {...stylex.props(styles.headerWrap)}>
        <Link to="/seasons" {...stylex.props(styles.backLink)}>
          {t('seasons.backToSeasons')}
        </Link>
        <div {...stylex.props(styles.titleRow)}>
          <h1 {...stylex.props(styles.title)}>{season.name}</h1>
          <div {...stylex.props(styles.actions)}>
            <Link
              to={`/seasons/${season.slug}/edit`}
              {...stylex.props(styles.primaryLink, focusRing.ringOffset)}
            >
              {t('seasons.editSeason')}
            </Link>
            <Button
              type="button"
              variant="danger"
              onClick={() => setShowDeleteDialog(true)}
              disabled={isDeleting}
            >
              {t('seasons.delete')}
            </Button>
          </div>
        </div>
      </div>

      {season.description && (
        <div {...stylex.props(styles.descriptionCard)}>
          <h2 {...stylex.props(styles.descriptionLabel)}>{t('seasons.description')}</h2>
          <p {...stylex.props(styles.descriptionText)}>{season.description}</p>
        </div>
      )}

      <dl {...stylex.props(styles.detailGrid)}>
        <div {...stylex.props(styles.detailCard)}>
          <dt {...stylex.props(styles.detailLabel)}>{t('seasons.startDate')}</dt>
          <dd {...stylex.props(styles.detailValue)}>{formatDate(season.startDate)}</dd>
        </div>
        <div {...stylex.props(styles.detailCard)}>
          <dt {...stylex.props(styles.detailLabel)}>{t('seasons.endDate')}</dt>
          <dd {...stylex.props(styles.detailValue)}>{formatDate(season.endDate)}</dd>
        </div>
        <div {...stylex.props(styles.detailCard)}>
          <dt {...stylex.props(styles.detailLabel)}>{t('seasons.defaultDayOfWeek')}</dt>
          <dd {...stylex.props(styles.detailValue)}>{dayOfWeekLabel}</dd>
        </div>
        <div {...stylex.props(styles.detailCard)}>
          <dt {...stylex.props(styles.detailLabel)}>{t('seasons.defaultStartTime')}</dt>
          <dd {...stylex.props(styles.detailValue)}>{season.defaultStartTime ?? '—'}</dd>
        </div>
        <div {...stylex.props(styles.detailCard)}>
          <dt {...stylex.props(styles.detailLabel)}>{t('seasons.defaultDuration')}</dt>
          <dd {...stylex.props(styles.detailValue)}>
            {season.defaultDurationMin
              ? `${season.defaultDurationMin} ${t('common.minutes')}`
              : '—'}
          </dd>
        </div>
      </dl>

      {warningCount > 0 && (
        <div role="status" {...stylex.props(styles.warningBannerStrong)}>
          {t('addSessions.warningBanner', { count: warningCount })}
        </div>
      )}

      {totalHints > 0 && (
        <div {...stylex.props(styles.hintBanner)}>
          <span>{t('hints.banner', { count: totalHints })}</span>
          <Link to={`/seasons/${season.slug}/coverage`} {...stylex.props(styles.hintBannerLink)}>
            {t('hints.bannerLink')}
          </Link>
        </div>
      )}

      <div>
        <div {...stylex.props(styles.sessionsHeader)}>
          <h2 {...stylex.props(styles.sectionHeading)}>{t('seasons.practiceSessions')}</h2>
          <div {...stylex.props(styles.sessionsActions)}>
            <Link to={`/seasons/${season.slug}/coverage`} {...stylex.props(styles.secondaryLink)}>
              {t('coverage.cta')}
            </Link>
            <Link
              to={`/seasons/${season.slug}/add-sessions`}
              {...stylex.props(styles.primaryLink, focusRing.ringOffset)}
            >
              {t('addSessions.cta')}
            </Link>
          </div>
        </div>
        {season.practiceSessions.length === 0 ? (
          <p {...stylex.props(styles.muted)}>{t('seasons.noPracticeSessions')}</p>
        ) : (
          <ul {...stylex.props(styles.sessionList)}>
            {season.practiceSessions.map(session => (
              <li key={session.id} {...stylex.props(styles.sessionItem)}>
                <Link
                  to={`/practise-sessions/${session.slug}`}
                  {...stylex.props(styles.sessionLink)}
                >
                  {session.name || t('sessions.untitledSession')}
                </Link>
                <span {...stylex.props(styles.sessionDate)}>
                  {session.scheduledAt
                    ? new Date(session.scheduledAt).toLocaleDateString('fi-FI')
                    : t('seasons.unscheduled')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {showDeleteDialog && (
        <div {...stylex.props(styles.modalOverlay)}>
          <div {...stylex.props(styles.modal)}>
            <h3 {...stylex.props(styles.modalTitle)}>{t('seasons.delete')}</h3>
            <p {...stylex.props(styles.modalBody)}>{t('seasons.deleteConfirm')}</p>
            <div {...stylex.props(styles.modalActions)}>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowDeleteDialog(false)}
                disabled={isDeleting}
              >
                {t('common.cancel')}
              </Button>
              <Form method="post">
                <input type="hidden" name="intent" value="delete" />
                <Button type="submit" variant="danger" disabled={isDeleting}>
                  {t('seasons.delete')}
                </Button>
              </Form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = stylex.create({
  page: {
    padding: spacing.lg,
  },
  headerWrap: {
    marginBottom: spacing.lg,
  },
  backLink: {
    color: {
      default: color.textAccent,
      ':hover': color.textAccentHover,
    },
    marginBottom: spacing.md,
    display: 'inline-flex',
    alignItems: 'center',
    textDecoration: 'none',
  },
  titleRow: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: spacing.sm,
    gap: '12px',
  },
  title: {
    fontSize: fontSize['3xl'],
    lineHeight: lineHeight['3xl'],
    fontWeight: fontWeight.bold,
  },
  actions: {
    display: 'flex',
    flexWrap: 'wrap',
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
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderDefault,
    paddingInline: '12px',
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
  descriptionCard: {
    marginBottom: spacing.lg,
    padding: spacing.md,
    backgroundColor: color.bgSecondary,
    borderRadius: borderRadius.lg,
  },
  descriptionLabel: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.semibold,
    color: color.textSecondary,
    marginBottom: spacing.sm,
  },
  descriptionText: {
    color: color.textSecondary,
    whiteSpace: 'pre-wrap',
  },
  detailGrid: {
    marginBottom: '2rem',
    display: 'grid',
    // Inline queries: StyleX orders overlapping media queries only when they are
    // literal strings, not `breakpoints` consts (ADR-0009).
    gridTemplateColumns: {
      default: 'repeat(1, minmax(0, 1fr))',
      '@media (min-width: 640px)': 'repeat(2, minmax(0, 1fr))',
      '@media (min-width: 1024px)': 'repeat(3, minmax(0, 1fr))',
    },
    gap: spacing.md,
  },
  detailCard: {
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderLight,
    padding: '12px',
  },
  detailLabel: {
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    textTransform: 'uppercase',
    color: color.textFaint,
  },
  detailValue: {
    marginTop: '4px',
  },
  warningBannerStrong: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.warningBorderStrong,
    backgroundColor: color.warningBg,
    padding: spacing.md,
    color: color.warningText,
  },
  hintBanner: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.warningBorder,
    backgroundColor: color.warningBg,
    padding: spacing.md,
    color: color.warningText,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  hintBannerLink: {
    fontWeight: fontWeight.semibold,
    textDecoration: 'underline',
    whiteSpace: 'nowrap',
    color: {
      default: 'inherit',
      ':hover': color.warningTextStrong,
    },
  },
  sessionsHeader: {
    marginBottom: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    flexWrap: 'wrap',
  },
  sectionHeading: {
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
    fontWeight: fontWeight.semibold,
  },
  sessionsActions: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing.sm,
  },
  muted: {
    color: color.textFaint,
  },
  sessionList: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.sm,
    listStyle: 'none',
    padding: 0,
    margin: 0,
  },
  sessionItem: {
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderLight,
    padding: '12px',
  },
  sessionLink: {
    color: color.textAccent,
    textDecoration: {
      default: 'none',
      ':hover': 'underline',
    },
  },
  sessionDate: {
    marginLeft: '12px',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textFaint,
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: color.bgOverlay,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
  },
  modal: {
    backgroundColor: color.bgPrimary,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    maxWidth: '28rem',
    width: '100%',
    marginInline: spacing.md,
    boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
  },
  modalTitle: {
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
    fontWeight: fontWeight.semibold,
    color: color.textPrimary,
    marginBottom: spacing.sm,
  },
  modalBody: {
    color: color.textMuted,
    marginBottom: spacing.lg,
  },
  modalActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
  },
});
