import * as stylex from '@stylexjs/stylex';
import { useTranslation } from 'react-i18next';
import SeasonForm from '~/components/SeasonForm';
import { fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';

type NewSeasonPageProps = {
  actionData?: {
    errors?: Record<string, string>;
    values?: Record<string, unknown>;
  };
};

export default function NewSeasonPage({ actionData }: NewSeasonPageProps) {
  const { t } = useTranslation();
  const errors = actionData?.errors;
  const values = actionData?.values;

  const defaults = values
    ? {
        name: typeof values.name === 'string' ? values.name : undefined,
        description: typeof values.description === 'string' ? values.description : undefined,
        startDate: typeof values.startDate === 'string' ? values.startDate : undefined,
        endDate: typeof values.endDate === 'string' ? values.endDate : undefined,
        defaultDayOfWeek:
          typeof values.defaultDayOfWeek === 'string' && values.defaultDayOfWeek !== ''
            ? Number(values.defaultDayOfWeek)
            : undefined,
        defaultStartTime:
          typeof values.defaultStartTime === 'string' ? values.defaultStartTime : undefined,
        defaultDurationMin:
          typeof values.defaultDurationMin === 'string' && values.defaultDurationMin !== ''
            ? Number(values.defaultDurationMin)
            : undefined,
      }
    : {
        defaultDayOfWeek: 3,
        defaultStartTime: '17:00',
        defaultDurationMin: 90,
      };

  return (
    <div {...stylex.props(styles.page)}>
      <h1 {...stylex.props(styles.title)}>{t('seasons.newSeasonTitle')}</h1>
      <SeasonForm
        defaults={defaults}
        errors={errors}
        submitText={t('seasons.create')}
        cancelHref="/seasons"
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
  title: {
    marginBottom: spacing.lg,
    fontSize: fontSize['3xl'],
    lineHeight: lineHeight['3xl'],
    fontWeight: fontWeight.bold,
  },
});
