import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { Form, Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '~/components/Button';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import { indentExerciseTypeName, type FlatExerciseTypeOption } from '~/utils/exerciseTypeTree';

type ExerciseTypeFormDefaults = {
  nameFi: string;
  nameEn: string;
  parentId: string | null;
};

type ExerciseTypeFormProps = {
  defaults: ExerciseTypeFormDefaults;
  // The possible parents in tree order. The edit page leaves out the category
  // itself and its descendants, so no move can make a cycle.
  parentOptions: FlatExerciseTypeOption[];
  // Shown read-only when editing; a new category gets its slug on save
  slug?: string;
  errors?: Record<string, string>;
  submitText: string;
  cancelHref: string;
};

export default function ExerciseTypeForm({
  defaults,
  parentOptions,
  slug,
  errors,
  submitText,
  cancelHref,
}: ExerciseTypeFormProps) {
  const { t } = useTranslation();
  const [nameFi, setNameFi] = useState(defaults.nameFi);
  const [nameEn, setNameEn] = useState(defaults.nameEn);
  const [parentId, setParentId] = useState(defaults.parentId ?? '');
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    if (!nameFi.trim()) {
      e.preventDefault();
      setClientErrors({ nameFi: t('exerciseTypeEditor.nameFiRequired') });
      return;
    }
    setClientErrors({});
  };

  const fieldError = (field: string): string | undefined => clientErrors[field] ?? errors?.[field];

  return (
    <Form method="post" onSubmit={handleSubmit} noValidate>
      <fieldset {...stylex.props(styles.fieldset)}>
        <legend {...stylex.props(styles.legend)}>{t('exerciseTypeEditor.detailsSection')}</legend>

        <div {...stylex.props(styles.field)}>
          <label htmlFor="nameFi" {...stylex.props(styles.fieldLabel)}>
            {t('exerciseTypeEditor.nameFi')} <span {...stylex.props(styles.required)}>*</span>
          </label>
          <input
            type="text"
            id="nameFi"
            name="nameFi"
            value={nameFi}
            onChange={e => setNameFi(e.target.value)}
            maxLength={255}
            aria-invalid={Boolean(fieldError('nameFi'))}
            aria-describedby={fieldError('nameFi') ? 'nameFi-error' : undefined}
            {...stylex.props(styles.input, Boolean(fieldError('nameFi')) && styles.inputError)}
          />
          {fieldError('nameFi') && (
            <p id="nameFi-error" {...stylex.props(styles.errorText)}>
              {fieldError('nameFi')}
            </p>
          )}
        </div>

        <div {...stylex.props(styles.field)}>
          <label htmlFor="nameEn" {...stylex.props(styles.fieldLabel)}>
            {t('exerciseTypeEditor.nameEn')}
          </label>
          <input
            type="text"
            id="nameEn"
            name="nameEn"
            value={nameEn}
            onChange={e => setNameEn(e.target.value)}
            maxLength={255}
            aria-describedby="nameEn-hint"
            {...stylex.props(styles.input, Boolean(fieldError('nameEn')) && styles.inputError)}
          />
          <p id="nameEn-hint" {...stylex.props(styles.hint)}>
            {t('exerciseTypeEditor.nameEnHint')}
          </p>
          {fieldError('nameEn') && (
            <p {...stylex.props(styles.errorText)}>{fieldError('nameEn')}</p>
          )}
        </div>

        <div {...stylex.props(styles.field)}>
          <label htmlFor="parentId" {...stylex.props(styles.fieldLabel)}>
            {t('exerciseTypeEditor.parent')}
          </label>
          <select
            id="parentId"
            name="parentId"
            value={parentId}
            onChange={e => setParentId(e.target.value)}
            {...stylex.props(styles.select, Boolean(fieldError('parentId')) && styles.inputError)}
          >
            <option value="">{t('exerciseTypeEditor.noParent')}</option>
            {parentOptions.map(option => (
              <option key={option.id} value={option.id}>
                {indentExerciseTypeName(option)}
              </option>
            ))}
          </select>
          {fieldError('parentId') && (
            <p {...stylex.props(styles.errorText)}>{fieldError('parentId')}</p>
          )}
        </div>

        {slug !== undefined && (
          <div {...stylex.props(styles.field)}>
            <label htmlFor="slug" {...stylex.props(styles.fieldLabel)}>
              {t('exerciseTypeEditor.slug')}
            </label>
            <input
              type="text"
              id="slug"
              value={slug}
              readOnly
              aria-describedby="slug-hint"
              {...stylex.props(styles.input, styles.readOnly)}
            />
            <p id="slug-hint" {...stylex.props(styles.hint)}>
              {t('exerciseTypeEditor.slugHint')}
            </p>
          </div>
        )}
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
  readOnly: {
    backgroundColor: color.bgSecondary,
    color: color.textSecondary,
  },
  inputError: {
    borderColor: color.textDanger,
  },
  hint: {
    marginTop: '4px',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textSecondary,
  },
  errorText: {
    marginTop: '4px',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textDanger,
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
