import * as stylex from '@stylexjs/stylex';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Exercise } from '@prisma/client';
import { exerciseFormSchema, type ExerciseFormData } from '~/schemas/exercise';
import { useEffect, useState } from 'react';
import type { ExerciseTypeOption } from '~/types';
import type MDEditor from '@uiw/react-md-editor';
import { isValidYouTubeInput } from '~/utils/youtube';
import { useTranslation } from 'react-i18next';
import { Form } from 'react-router';
import { Button } from '~/components/Button';

type SerializedExercise = Omit<Exercise, 'createdAt' | 'updatedAt'> & {
  createdAt: Date;
  updatedAt: Date;
};

type ExerciseFormProps = {
  exercise?: SerializedExercise;
  submitText?: string;
  showSaveAndContinue?: boolean;
  errors?: Record<string, string>;
  defaultValues?: Partial<ExerciseFormData>;
  exerciseTypes: ExerciseTypeOption[];
};

export function ExerciseForm({
  exercise,
  submitText,
  showSaveAndContinue = false,
  errors,
  defaultValues,
  exerciseTypes,
}: ExerciseFormProps) {
  const [MDEditorComponent, setMDEditorComponent] = useState<typeof MDEditor | null>(null);
  const [showRemoveDialog, setShowRemoveDialog] = useState(false);
  const [imageToRemove, setImageToRemove] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    setMounted(true);
    // Dynamically import MDEditor only on the client side
    import('@uiw/react-md-editor').then(mod => {
      setMDEditorComponent(() => mod.default);
    });
  }, []);

  const {
    register,
    control,
    formState: { errors: formErrors },
    setError,
  } = useForm<ExerciseFormData>({
    resolver: zodResolver(exerciseFormSchema),
    values:
      (defaultValues as ExerciseFormData | undefined) ||
      (exercise
        ? {
            name: exercise.name ?? '',
            description: exercise.description ?? '',
            content: exercise.content ?? '',
            youtubeVideo: exercise.youtubeVideo ?? '',
            duration: String(exercise.duration ?? 0),
            exerciseTypeId: exercise.exerciseTypeId ?? '',
          }
        : undefined),
  });

  // Set server-side errors
  useEffect(() => {
    if (errors) {
      Object.entries(errors).forEach(([field, message]) => {
        setError(field as keyof ExerciseFormData, {
          type: 'server',
          message,
        });
      });
    }
  }, [errors, setError]);

  return (
    <div {...stylex.props(formStyles.stack)}>
      <Form method="post" encType="multipart/form-data" {...stylex.props(formStyles.stack)}>
        <div>
          <label htmlFor="name" {...stylex.props(formStyles.fieldLabel)}>
            {t('exercises.name')}
          </label>
          <input type="text" id="name" {...register('name')} {...stylex.props(formStyles.input)} />
          {formErrors.name && (
            <p {...stylex.props(formStyles.errorText)}>{formErrors.name.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="description" {...stylex.props(formStyles.fieldLabel)}>
            {t('exercises.description')}
          </label>
          <textarea
            id="description"
            rows={3}
            {...register('description')}
            {...stylex.props(formStyles.input)}
          />
          {formErrors.description && (
            <p {...stylex.props(formStyles.errorText)}>{formErrors.description.message}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="content"
            {...stylex.props(formStyles.fieldLabel, formStyles.contentLabel)}
          >
            {t('exercises.content')}
          </label>
          <Controller
            name="content"
            control={control}
            render={({ field: { onChange, value } }) => (
              <>
                <div key={mounted ? 'editor' : 'textarea'}>
                  {mounted && MDEditorComponent ? (
                    <MDEditorComponent
                      value={value}
                      onChange={onChange}
                      preview="edit"
                      height={400}
                      extraCommands={[
                        {
                          name: 'youtube',
                          keyCommand: 'youtube',
                          buttonProps: {
                            'aria-label': 'Insert YouTube video',
                            title: 'Insert YouTube video',
                          },
                          icon: (
                            <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
                              <path d="M8.051 1.999h.089c.822.003 4.987.033 6.11.335a2.01 2.01 0 0 1 1.415 1.42c.101.38.172.883.22 1.402l.01.104.022.26.008.104c.065.914.073 1.77.074 1.957v.075c-.001.194-.01 1.108-.082 2.06l-.008.105-.009.104c-.05.572-.124 1.14-.235 1.558a2.007 2.007 0 0 1-1.415 1.42c-1.16.312-5.569.334-6.18.335h-.142c-.309 0-1.587-.006-2.927-.052l-.17-.006-.087-.004-.171-.007-.171-.007c-1.11-.049-2.167-.128-2.654-.26a2.007 2.007 0 0 1-1.415-1.419c-.111-.417-.185-.986-.235-1.558L.09 9.82l-.008-.104A31.4 31.4 0 0 1 0 7.68v-.123c.002-.215.01-.958.064-1.778l.007-.103.003-.052.008-.104.022-.26.01-.104c.048-.519.119-1.023.22-1.402a2.007 2.007 0 0 1 1.415-1.42c.487-.13 1.544-.21 2.654-.26l.17-.007.172-.006.086-.003.171-.007A99.788 99.788 0 0 1 7.858 2h.193zM6.4 5.209v4.818l4.157-2.408L6.4 5.209z" />
                            </svg>
                          ),
                          execute: (state, api) => {
                            const videoInput = window.prompt('Enter YouTube video ID or URL:');
                            if (videoInput) {
                              if (isValidYouTubeInput(videoInput)) {
                                const modifyText = `@[youtube](${videoInput})`;
                                api.replaceSelection(modifyText);
                              } else {
                                window.alert(
                                  'Invalid YouTube URL or video ID. Please enter a valid YouTube URL (youtube.com or youtu.be) or an 11-character video ID.'
                                );
                              }
                            }
                          },
                        },
                      ]}
                    />
                  ) : (
                    <textarea
                      id="content"
                      name="content"
                      rows={10}
                      value={value}
                      onChange={e => onChange(e.target.value)}
                      {...stylex.props(formStyles.input)}
                    />
                  )}
                </div>
                <input type="hidden" name="content" value={value} />
              </>
            )}
          />
          {formErrors.content && (
            <p {...stylex.props(formStyles.errorText)}>{formErrors.content.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="exerciseTypeId" {...stylex.props(formStyles.fieldLabel)}>
            {t('exercises.exerciseType')}
          </label>
          <select
            id="exerciseTypeId"
            {...register('exerciseTypeId')}
            {...stylex.props(formStyles.input)}
          >
            <option value="">{t('exercises.selectExerciseType')}</option>
            {exerciseTypes.map(type => (
              <optgroup key={type.id} label={type.name}>
                <option value={type.id}>{type.name}</option>
                {type.children?.map(child => (
                  <option key={child.id} value={child.id}>
                    ↳ {child.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {formErrors.exerciseTypeId && (
            <p {...stylex.props(formStyles.errorText)}>{formErrors.exerciseTypeId.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="image" {...stylex.props(formStyles.fieldLabel)}>
            {t('exercises.image')}
          </label>
          <input
            type="file"
            id="image"
            name="image"
            accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
            {...stylex.props(formStyles.fileInput)}
          />
          {exercise?.image && !imageToRemove && (
            <div {...stylex.props(formStyles.imageRow)}>
              <p {...stylex.props(formStyles.muted)}>
                Current:{' '}
                <a
                  href={exercise.image}
                  target="_blank"
                  rel="noopener noreferrer"
                  {...stylex.props(formStyles.linkAccent)}
                >
                  {exercise.image}
                </a>
              </p>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setImageToRemove(exercise.image);
                  setShowRemoveDialog(true);
                }}
                style={formStyles.dangerGhost}
              >
                {t('exercises.remove')}
              </Button>
            </div>
          )}
          {imageToRemove && (
            <>
              <input type="hidden" name="removeImage" value="true" />
              <p {...stylex.props(formStyles.warningText)}>{t('exercises.imageWillBeRemoved')}</p>
            </>
          )}
        </div>

        <div>
          <label htmlFor="youtubeVideo" {...stylex.props(formStyles.fieldLabel)}>
            {t('exercises.youtubeVideoUrl')}
          </label>
          <input
            type="text"
            id="youtubeVideo"
            {...register('youtubeVideo')}
            {...stylex.props(formStyles.input)}
          />
          {formErrors.youtubeVideo && (
            <p {...stylex.props(formStyles.errorText)}>{formErrors.youtubeVideo.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="duration" {...stylex.props(formStyles.fieldLabel)}>
            {t('exercises.duration')}
          </label>
          <input
            type="number"
            id="duration"
            min="1"
            max="255"
            {...register('duration')}
            {...stylex.props(formStyles.input)}
          />
          {formErrors.duration && (
            <p {...stylex.props(formStyles.errorText)}>{formErrors.duration.message}</p>
          )}
        </div>

        <div {...stylex.props(formStyles.actions)}>
          {showSaveAndContinue && (
            <Button type="submit" name="saveAndContinue" value="true" variant="secondary">
              {t('exercises.saveAndContinue')}
            </Button>
          )}
          <Button type="submit">{submitText || t('common.save')}</Button>
        </div>
      </Form>

      {showRemoveDialog && (
        <div {...stylex.props(formStyles.modalOverlay)}>
          <div {...stylex.props(formStyles.modal)}>
            <h3 {...stylex.props(formStyles.modalTitle)}>{t('exercises.removeImage')}</h3>
            <p {...stylex.props(formStyles.modalBody)}>{t('exercises.removeImageConfirm')}</p>
            <div {...stylex.props(formStyles.actions)}>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setShowRemoveDialog(false);
                  setImageToRemove(null);
                }}
              >
                {t('common.cancel')}
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={() => {
                  setShowRemoveDialog(false);
                }}
              >
                {t('exercises.remove')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const formStyles = stylex.create({
  stack: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.md,
  },
  fieldLabel: {
    display: 'block',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    color: color.textSecondary,
  },
  contentLabel: {
    marginBottom: spacing.sm,
  },
  input: {
    marginTop: '4px',
    display: 'block',
    width: '100%',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderDefault,
    boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    paddingInline: '12px',
    paddingBlock: spacing.sm,
    fontSize: fontSize.base,
    lineHeight: lineHeight.base,
  },
  fileInput: {
    marginTop: '4px',
    display: 'block',
    width: '100%',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textFaint,
    '::file-selector-button': {
      marginRight: spacing.md,
      paddingBlock: spacing.sm,
      paddingInline: spacing.md,
      borderRadius: borderRadius.md,
      borderWidth: 0,
      borderStyle: 'none',
      fontSize: fontSize.sm,
      lineHeight: lineHeight.sm,
      fontWeight: fontWeight.semibold,
      color: color.accentButtonText,
      backgroundColor: {
        default: color.accentBg,
        ':hover': color.accentButtonBgHover,
      },
    },
  },
  imageRow: {
    marginTop: spacing.sm,
    display: 'flex',
    alignItems: 'center',
    gap: spacing.md,
  },
  muted: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textFaint,
  },
  linkAccent: {
    color: color.textAccent,
    textDecoration: {
      default: 'none',
      ':hover': 'underline',
    },
  },
  warningText: {
    marginTop: spacing.sm,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textWarning,
  },
  errorText: {
    marginTop: '4px',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textDanger,
  },
  actions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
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
  dangerGhost: {
    color: {
      default: color.textDanger,
      ':hover': color.textDangerHover,
    },
  },
});
