import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { useSubmit } from 'react-router';
import { ExerciseForm } from '~/components/ExerciseForm';
import { Button } from '~/components/Button';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import type { Exercise } from '@prisma/client';
import type { ExerciseTypeOption } from '~/types';
import { useTranslation } from 'react-i18next';

type SerializedExercise = Omit<Exercise, 'createdAt' | 'updatedAt'> & {
  createdAt: Date;
  updatedAt: Date;
};

type EditExercisePageProps = {
  exercise: SerializedExercise;
  exerciseTypes: ExerciseTypeOption[];
  actionData?: {
    success?: boolean;
    message?: string;
    errors?: Record<string, string>;
    values?: Record<string, unknown>;
  };
};

export default function EditExercisePage({
  exercise,
  exerciseTypes,
  actionData,
}: EditExercisePageProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const submit = useSubmit();
  const { t } = useTranslation();

  const handleDeleteClick = () => {
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = () => {
    const formData = new FormData();
    formData.append('intent', 'delete');
    submit(formData, { method: 'post' });
    setShowDeleteDialog(false);
  };

  const handleDeleteCancel = () => {
    setShowDeleteDialog(false);
  };

  return (
    <div {...stylex.props(styles.page)}>
      <h1 {...stylex.props(styles.title)}>{t('exercises.edit')}</h1>

      {actionData && 'success' in actionData && actionData.success && (
        <div {...stylex.props(styles.successBanner)}>
          <p {...stylex.props(styles.successText)}>{actionData.message}</p>
        </div>
      )}

      <ExerciseForm
        exercise={exercise}
        submitText={t('exercises.updateExercise')}
        showSaveAndContinue={true}
        errors={actionData && 'errors' in actionData ? actionData.errors : undefined}
        defaultValues={actionData && 'values' in actionData ? actionData.values : undefined}
        exerciseTypes={exerciseTypes}
      />

      <div {...stylex.props(styles.deleteSection)}>
        <Button type="button" variant="danger" onClick={handleDeleteClick}>
          {t('exercises.delete')}
        </Button>
      </div>

      {showDeleteDialog && (
        <div {...stylex.props(styles.modalOverlay)}>
          <div {...stylex.props(styles.modal)}>
            <h2 {...stylex.props(styles.modalTitle)}>{t('exercises.delete')}</h2>
            <p {...stylex.props(styles.modalBody)}>{t('exercises.deleteConfirmPermanent')}</p>
            <div {...stylex.props(styles.modalActions)}>
              <Button type="button" variant="secondary" onClick={handleDeleteCancel}>
                {t('common.cancel')}
              </Button>
              <Button type="button" variant="danger" onClick={handleDeleteConfirm}>
                {t('common.delete')}
              </Button>
            </div>
          </div>
        </div>
      )}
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
  successBanner: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: color.successBg,
    padding: spacing.md,
  },
  successText: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.successText,
  },
  deleteSection: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopStyle: 'solid',
    borderTopColor: color.borderLight,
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
  },
  modalTitle: {
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.md,
  },
  modalBody: {
    color: color.textSecondary,
    marginBottom: spacing.lg,
  },
  modalActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
  },
});
