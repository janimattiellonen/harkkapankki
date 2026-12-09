import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { Form, useNavigation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '~/components/Button';
import ExerciseTypeForm from '~/components/ExerciseTypeForm';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import type { FlatExerciseTypeOption } from '~/utils/exerciseTypeTree';

type EditExerciseTypePageProps = {
  exerciseType: {
    id: string;
    slug: string;
    nameFi: string;
    nameEn: string;
    parentId: string | null;
  };
  parentOptions: FlatExerciseTypeOption[];
  usage: {
    subtypes: number;
    exercises: number;
    sessionItems: number;
    sections: string[];
  };
  errors?: Record<string, string>;
  // The database refused the delete, though the page showed nothing in the way
  deleteBlocked?: boolean;
};

export default function EditExerciseTypePage({
  exerciseType,
  parentOptions,
  usage,
  errors,
  deleteBlocked,
}: EditExerciseTypePageProps) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const isDeleting = navigation.state !== 'idle' && navigation.formData?.get('intent') === 'delete';
  // Subtypes, exercises and session items block a delete; section links don't (ADR-0011)
  const blockers = [
    { key: 'usageSubtypes', count: usage.subtypes },
    { key: 'usageExercises', count: usage.exercises },
    { key: 'usageSessionItems', count: usage.sessionItems },
  ].filter(blocker => blocker.count > 0);
  const isInUse = blockers.length > 0;

  return (
    <div {...stylex.props(styles.page)}>
      <h1 {...stylex.props(styles.title)}>
        {t('exerciseTypeEditor.editTitle', { type: exerciseType.nameFi })}
      </h1>

      <ExerciseTypeForm
        defaults={exerciseType}
        parentOptions={parentOptions}
        slug={exerciseType.slug}
        errors={errors}
        submitText={t('common.save')}
        cancelHref="/exercise-types"
      />

      <section aria-labelledby="delete-heading" {...stylex.props(styles.deleteSection)}>
        <h2 id="delete-heading" {...stylex.props(styles.deleteHeading)}>
          {t('exerciseTypeEditor.deleteSection')}
        </h2>

        {deleteBlocked && (
          <p role="alert" {...stylex.props(styles.error)}>
            {t('exerciseTypeEditor.deleteBlocked')}
          </p>
        )}

        {isInUse ? (
          <>
            <p {...stylex.props(styles.text)}>{t('exerciseTypeEditor.cannotDelete')}</p>
            <ul {...stylex.props(styles.blockers)}>
              {blockers.map(blocker => (
                <li key={blocker.key}>
                  {t(`exerciseTypeEditor.${blocker.key}`, { count: blocker.count })}
                </li>
              ))}
            </ul>
            <p {...stylex.props(styles.text)}>{t('exerciseTypeEditor.cannotDeleteHint')}</p>
          </>
        ) : (
          <p {...stylex.props(styles.text)}>{t('exerciseTypeEditor.canDelete')}</p>
        )}

        <div {...stylex.props(styles.deleteActions)}>
          <Button
            type="button"
            variant="danger"
            onClick={() => setShowDeleteDialog(true)}
            disabled={isInUse || isDeleting}
          >
            {t('exerciseTypeEditor.delete')}
          </Button>
        </div>
      </section>

      {showDeleteDialog && !isInUse && (
        <div {...stylex.props(styles.modalOverlay)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            {...stylex.props(styles.modal)}
          >
            <h3 id="delete-dialog-title" {...stylex.props(styles.modalTitle)}>
              {t('exerciseTypeEditor.delete')}
            </h3>
            <p {...stylex.props(styles.modalBody)}>
              {t('exerciseTypeEditor.deleteConfirm', { type: exerciseType.nameFi })}
            </p>
            {usage.sections.length > 0 && (
              <p {...stylex.props(styles.modalBody)}>
                {t('exerciseTypeEditor.deleteRemovesLinks', {
                  sections: usage.sections.join(', '),
                })}
              </p>
            )}
            <div {...stylex.props(styles.modalActions)}>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowDeleteDialog(false)}
                disabled={isDeleting}
              >
                {t('common.cancel')}
              </Button>
              <Form method="post" onSubmit={() => setShowDeleteDialog(false)}>
                <input type="hidden" name="intent" value="delete" />
                <Button type="submit" variant="danger" disabled={isDeleting}>
                  {t('exerciseTypeEditor.delete')}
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
  deleteSection: {
    marginTop: spacing.xl,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.dangerBorder,
    borderRadius: borderRadius.sm,
    padding: spacing.md,
  },
  deleteHeading: {
    marginBottom: spacing.sm,
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
    fontWeight: fontWeight.semibold,
  },
  error: {
    marginBottom: spacing.sm,
    color: color.textDanger,
  },
  text: {
    color: color.textSecondary,
  },
  blockers: {
    marginBlock: spacing.sm,
    paddingLeft: spacing.lg,
    listStyle: 'disc',
    color: color.textPrimary,
  },
  deleteActions: {
    marginTop: spacing.md,
    display: 'flex',
    justifyContent: 'flex-end',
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
