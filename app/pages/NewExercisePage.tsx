import * as stylex from '@stylexjs/stylex';
import { ExerciseForm } from '~/components/ExerciseForm';
import { fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import type { ExerciseTypeOption } from '~/types';

type NewExercisePageProps = {
  exerciseTypes: ExerciseTypeOption[];
  actionData?: {
    errors?: Record<string, string>;
    values?: Record<string, unknown>;
  };
};

export default function NewExercisePage({ exerciseTypes, actionData }: NewExercisePageProps) {
  return (
    <div {...stylex.props(styles.page)}>
      <h1 {...stylex.props(styles.title)}>New Exercise</h1>
      <ExerciseForm
        submitText="Create Exercise"
        errors={actionData && 'errors' in actionData ? actionData.errors : undefined}
        defaultValues={actionData && 'values' in actionData ? actionData.values : undefined}
        exerciseTypes={exerciseTypes}
      />
    </div>
  );
}

const styles = stylex.create({
  page: {
    marginInline: 'auto',
    maxWidth: '48rem',
    padding: spacing.lg,
  },
  title: {
    marginBottom: spacing.lg,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight['2xl'],
    fontWeight: fontWeight.bold,
  },
});
