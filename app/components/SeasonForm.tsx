import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { Form, Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '~/components/Button';
import { color } from '~/styles/tokens.stylex';
import {
  borderRadius,
  breakpoints,
  fontSize,
  fontWeight,
  lineHeight,
  spacing,
} from '~/styles/constants.stylex';

const ISO_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

type SeasonFormDefaults = {
  name?: string;
  description?: string | null;
  startDate?: string;
  endDate?: string;
  defaultDayOfWeek?: number | null;
  defaultStartTime?: string | null;
  defaultDurationMin?: number | null;
};

type SeasonFormProps = {
  defaults?: SeasonFormDefaults;
  errors?: Record<string, string>;
  submitText: string;
  cancelHref: string;
};

export default function SeasonForm({ defaults, errors, submitText, cancelHref }: SeasonFormProps) {
  const { t } = useTranslation();

  const [name, setName] = useState(defaults?.name ?? '');
  const [description, setDescription] = useState(defaults?.description ?? '');
  const [startDate, setStartDate] = useState(defaults?.startDate ?? '');
  const [endDate, setEndDate] = useState(defaults?.endDate ?? '');
  const [defaultDayOfWeek, setDefaultDayOfWeek] = useState<string>(
    defaults?.defaultDayOfWeek ? String(defaults.defaultDayOfWeek) : ''
  );
  const [defaultStartTime, setDefaultStartTime] = useState(defaults?.defaultStartTime ?? '');
  const [defaultDurationMin, setDefaultDurationMin] = useState<string>(
    defaults?.defaultDurationMin ? String(defaults.defaultDurationMin) : ''
  );

  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const next: Record<string, string> = {};
    if (!name.trim()) {
      next.name = t('seasons.nameRequired');
    }
    if (startDate && endDate && endDate < startDate) {
      next.endDate = t('seasons.endDateAfterStartDate');
    }
    if (Object.keys(next).length > 0) {
      e.preventDefault();
      setClientErrors(next);
      return;
    }
    setClientErrors({});
  };

  const fieldError = (field: string): string | undefined => clientErrors[field] ?? errors?.[field];

  const startDateIsInPast = ((): boolean => {
    if (!startDate) {
      return false;
    }
    const parsed = new Date(startDate);
    if (Number.isNaN(parsed.getTime())) {
      return false;
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return parsed < today;
  })();

  return (
    <Form method="post" onSubmit={handleSubmit} noValidate>
      <fieldset {...stylex.props(styles.fieldset)}>
        <legend {...stylex.props(styles.legend)}>{t('seasons.detailsSection')}</legend>

        <div {...stylex.props(styles.field)}>
          <label htmlFor="name" {...stylex.props(styles.fieldLabel)}>
            {t('seasons.name')} <span {...stylex.props(styles.required)}>*</span>
          </label>
          <input
            type="text"
            id="name"
            name="name"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder={t('seasons.namePlaceholder')}
            {...stylex.props(styles.input, Boolean(fieldError('name')) && styles.inputError)}
          />
          {fieldError('name') && <p {...stylex.props(styles.errorText)}>{fieldError('name')}</p>}
        </div>

        <div {...stylex.props(styles.field)}>
          <label htmlFor="description" {...stylex.props(styles.fieldLabel)}>
            {t('seasons.descriptionOptional')}
          </label>
          <textarea
            id="description"
            name="description"
            value={description}
            onChange={e => setDescription(e.target.value)}
            rows={2}
            placeholder={t('seasons.descriptionPlaceholder')}
            {...stylex.props(styles.input)}
          />
          {fieldError('description') && (
            <p {...stylex.props(styles.errorText)}>{fieldError('description')}</p>
          )}
        </div>

        <div {...stylex.props(styles.gridTwo)}>
          <div>
            <label htmlFor="startDate" {...stylex.props(styles.fieldLabel)}>
              {t('seasons.startDateOptional')}
            </label>
            <input
              type="date"
              id="startDate"
              name="startDate"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              {...stylex.props(styles.input, Boolean(fieldError('startDate')) && styles.inputError)}
            />
            {fieldError('startDate') && (
              <p {...stylex.props(styles.errorText)}>{fieldError('startDate')}</p>
            )}
            {!fieldError('startDate') && startDateIsInPast && (
              <p {...stylex.props(styles.warningText)}>{t('seasons.startDateInPast')}</p>
            )}
          </div>
          <div>
            <label htmlFor="endDate" {...stylex.props(styles.fieldLabel)}>
              {t('seasons.endDateOptional')}
            </label>
            <input
              type="date"
              id="endDate"
              name="endDate"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              {...stylex.props(styles.input, Boolean(fieldError('endDate')) && styles.inputError)}
            />
            {fieldError('endDate') && (
              <p {...stylex.props(styles.errorText)}>{fieldError('endDate')}</p>
            )}
          </div>
        </div>

        <div {...stylex.props(styles.gridThree)}>
          <div>
            <label htmlFor="defaultDayOfWeek" {...stylex.props(styles.fieldLabel)}>
              {t('seasons.defaultDayOfWeek')}
            </label>
            <select
              id="defaultDayOfWeek"
              name="defaultDayOfWeek"
              value={defaultDayOfWeek}
              onChange={e => setDefaultDayOfWeek(e.target.value)}
              {...stylex.props(styles.select)}
            >
              <option value="">{t('seasons.notSet')}</option>
              {ISO_WEEKDAYS.map(day => (
                <option key={day} value={day}>
                  {t(`seasons.weekdays.${day}`)}
                </option>
              ))}
            </select>
            {fieldError('defaultDayOfWeek') && (
              <p {...stylex.props(styles.errorText)}>{fieldError('defaultDayOfWeek')}</p>
            )}
          </div>
          <div>
            <label htmlFor="defaultStartTime" {...stylex.props(styles.fieldLabel)}>
              {t('seasons.defaultStartTime')}
            </label>
            <input
              type="time"
              id="defaultStartTime"
              name="defaultStartTime"
              value={defaultStartTime}
              onChange={e => setDefaultStartTime(e.target.value)}
              {...stylex.props(styles.select)}
            />
            {fieldError('defaultStartTime') && (
              <p {...stylex.props(styles.errorText)}>{fieldError('defaultStartTime')}</p>
            )}
          </div>
          <div>
            <label htmlFor="defaultDurationMin" {...stylex.props(styles.fieldLabel)}>
              {t('seasons.defaultDuration')}
            </label>
            <select
              id="defaultDurationMin"
              name="defaultDurationMin"
              value={defaultDurationMin}
              onChange={e => setDefaultDurationMin(e.target.value)}
              {...stylex.props(styles.select)}
            >
              <option value="">{t('seasons.notSet')}</option>
              <option value="60">60 {t('common.minutes')}</option>
              <option value="90">90 {t('common.minutes')}</option>
            </select>
            {fieldError('defaultDurationMin') && (
              <p {...stylex.props(styles.errorText)}>{fieldError('defaultDurationMin')}</p>
            )}
          </div>
        </div>
      </fieldset>

      <div {...stylex.props(styles.actions)}>
        <Link to={cancelHref} {...stylex.props(styles.cancel)}>
          {t('common.cancel')}
        </Link>
        <Button type="submit">{submitText}</Button>
      </div>
    </Form>
  );
}

const styles = stylex.create({
  fieldset: {
    marginBottom: spacing.lg,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderLight,
    padding: spacing.md,
    minWidth: 0,
  },
  legend: {
    paddingInline: spacing.sm,
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
    fontWeight: fontWeight.semibold,
  },
  field: {
    marginBottom: spacing.md,
  },
  fieldLabel: {
    marginBottom: '4px',
    display: 'block',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
  },
  required: {
    color: color.textRequired,
  },
  input: {
    width: '100%',
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderDefault,
    paddingInline: '12px',
    paddingBlock: spacing.sm,
    fontSize: fontSize.base,
    lineHeight: lineHeight.base,
  },
  inputError: {
    borderColor: color.textDanger,
  },
  errorText: {
    marginTop: '4px',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textDanger,
  },
  warningText: {
    marginTop: '4px',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.warningLabel,
  },
  gridTwo: {
    marginBottom: spacing.md,
    display: 'grid',
    gridTemplateColumns: {
      default: 'repeat(1, minmax(0, 1fr))',
      [breakpoints.md]: 'repeat(2, minmax(0, 1fr))',
    },
    gap: spacing.md,
  },
  gridThree: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'repeat(1, minmax(0, 1fr))',
      [breakpoints.sm]: 'repeat(3, minmax(0, 1fr))',
    },
    gap: spacing.md,
  },
  select: {
    height: '2.5rem',
    width: '100%',
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderDefault,
    paddingInline: '12px',
    fontSize: fontSize.base,
    lineHeight: lineHeight.base,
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
