import * as stylex from '@stylexjs/stylex';
import { useTranslation } from 'react-i18next';
import ExerciseTypeForm from '~/components/ExerciseTypeForm';
import { fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import type { FlatExerciseTypeOption } from '~/utils/exerciseTypeTree';

type NewExerciseTypePageProps = {
  parentOptions: FlatExerciseTypeOption[];
  // Preselected when the coach came from a row's "Add subtype" link
  defaultParentId: string | null;
  errors?: Record<string, string>;
};

export default function NewExerciseTypePage({
  parentOptions,
  defaultParentId,
  errors,
}: NewExerciseTypePageProps) {
  const { t } = useTranslation();

  return (
    <div {...stylex.props(styles.page)}>
      <h1 {...stylex.props(styles.title)}>{t('exerciseTypeEditor.newTitle')}</h1>
      <ExerciseTypeForm
        defaults={{ nameFi: '', nameEn: '', parentId: defaultParentId }}
        parentOptions={parentOptions}
        errors={errors}
        submitText={t('exerciseTypeEditor.create')}
        cancelHref="/exercise-types"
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
