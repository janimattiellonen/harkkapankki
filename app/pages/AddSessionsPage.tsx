import * as stylex from '@stylexjs/stylex';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import AddSessionsForm from '~/components/AddSessionsForm';
import { color } from '~/styles/tokens.stylex';
import { fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';

type SeasonDefaults = {
  slug: string;
  name: string;
  startDate: Date | string | null;
  endDate: Date | string | null;
  defaultDayOfWeek: number | null;
  defaultStartTime: string | null;
  defaultDurationMin: number | null;
};

type AddSessionsPageProps = {
  season: SeasonDefaults;
  actionData?: {
    errors?: Record<string, string>;
  };
};

export default function AddSessionsPage({ season, actionData }: AddSessionsPageProps) {
  const { t } = useTranslation();

  return (
    <div {...stylex.props(styles.page)}>
      <div {...stylex.props(styles.backWrap)}>
        <Link to={`/seasons/${season.slug}`} {...stylex.props(styles.backLink)}>
          {t('seasons.backToSeasons')}
        </Link>
      </div>
      <h1 {...stylex.props(styles.title)}>{t('addSessions.title')}</h1>
      <p {...stylex.props(styles.subtitle)}>{t('addSessions.subtitle', { season: season.name })}</p>

      <AddSessionsForm
        season={season}
        cancelHref={`/seasons/${season.slug}`}
        submitText={t('addSessions.submit')}
        errors={actionData?.errors}
      />
    </div>
  );
}

const styles = stylex.create({
  page: {
    marginInline: 'auto',
    maxWidth: '56rem',
    padding: spacing.lg,
  },
  backWrap: {
    marginBottom: spacing.md,
  },
  backLink: {
    color: {
      default: color.textAccent,
      ':hover': color.textAccentHover,
    },
    display: 'inline-flex',
    alignItems: 'center',
    textDecoration: 'none',
  },
  title: {
    marginBottom: spacing.sm,
    fontSize: fontSize['3xl'],
    lineHeight: lineHeight['3xl'],
    fontWeight: fontWeight.bold,
  },
  subtitle: {
    marginBottom: spacing.lg,
    color: color.textMuted,
  },
});
