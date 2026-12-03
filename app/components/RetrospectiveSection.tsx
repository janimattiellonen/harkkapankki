import * as stylex from '@stylexjs/stylex';
import { useEffect, useState } from 'react';
import { Form, useNavigation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type MDEditor from '@uiw/react-md-editor';
import { Button } from '~/components/Button';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import { retrospectiveFormSchema, type RetrospectiveFormInput } from '~/schemas/retrospective';

type SerializedRetrospective = {
  id: string;
  participantCount: number;
  summary: string;
  wentWell: string | null;
  improvements: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
};

type RetrospectiveActionData = {
  intent: string | null;
  fieldErrors: Record<string, string>;
  formError?: string;
};

type RetrospectiveSectionProps = {
  retrospective: SerializedRetrospective | null | undefined;
  actionData?: RetrospectiveActionData;
};

const isRetrospectiveIntent = (intent: string | null | undefined) =>
  intent === 'retrospective-create' ||
  intent === 'retrospective-update' ||
  intent === 'retrospective-delete';

export function RetrospectiveSection({ retrospective, actionData }: RetrospectiveSectionProps) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const retroId = retrospective?.id ?? null;
  const retroUpdatedAt = retrospective?.updatedAt ?? null;

  // After a successful create/update/delete the action redirects back to
  // this same URL, so the component stays mounted and any local UI flags
  // would persist. Reset them whenever the retrospective's identity
  // changes (created, updated, or deleted). Validation failures don't
  // change identity, so the form correctly stays open with its errors.
  useEffect(() => {
    setIsEditing(false);
    setShowDeleteDialog(false);
  }, [retroId, retroUpdatedAt]);

  const hasRetro = Boolean(retrospective);
  const isCreating = !hasRetro && isEditing;
  const isUpdating = hasRetro && isEditing;

  const isSubmitting =
    navigation.state === 'submitting' &&
    isRetrospectiveIntent(navigation.formData?.get('intent') as string | null);
  const isDeleting =
    navigation.state === 'submitting' &&
    navigation.formData?.get('intent') === 'retrospective-delete';

  const showFieldErrors =
    actionData?.intent === 'retrospective-create' || actionData?.intent === 'retrospective-update';
  const showFormError = isRetrospectiveIntent(actionData?.intent ?? null);

  return (
    <section {...stylex.props(styles.section)}>
      <h2 {...stylex.props(styles.heading)}>{t('retrospective.title')}</h2>

      {showFormError && actionData?.formError ? (
        <div {...stylex.props(styles.formError)}>{actionData.formError}</div>
      ) : null}

      {!hasRetro && !isCreating ? (
        <div {...stylex.props(styles.emptyCard)}>
          <p {...stylex.props(styles.emptyHint)}>{t('retrospective.emptyHint')}</p>
          <Button type="button" onClick={() => setIsEditing(true)}>
            {t('retrospective.add')}
          </Button>
        </div>
      ) : null}

      {hasRetro && !isUpdating ? (
        <ReadView
          retrospective={retrospective!}
          onEdit={() => setIsEditing(true)}
          onDelete={() => setShowDeleteDialog(true)}
          isDeleting={isDeleting}
        />
      ) : null}

      {isEditing ? (
        <RetrospectiveForm
          retrospective={retrospective ?? null}
          fieldErrors={showFieldErrors ? (actionData?.fieldErrors ?? {}) : {}}
          isSubmitting={isSubmitting}
          onCancel={() => setIsEditing(false)}
        />
      ) : null}

      {showDeleteDialog && retrospective ? (
        <DeleteDialog
          retrospectiveId={retrospective.id}
          isDeleting={isDeleting}
          onCancel={() => setShowDeleteDialog(false)}
        />
      ) : null}
    </section>
  );
}

type ReadViewProps = {
  retrospective: SerializedRetrospective;
  onEdit: () => void;
  onDelete: () => void;
  isDeleting: boolean;
};

function ReadView({ retrospective, onEdit, onDelete, isDeleting }: ReadViewProps) {
  const { t } = useTranslation();
  const [MarkdownComponent, setMarkdownComponent] = useState<typeof MDEditor.Markdown | null>(null);

  useEffect(() => {
    import('@uiw/react-md-editor').then(mod => {
      setMarkdownComponent(() => mod.default.Markdown);
    });
  }, []);

  const renderMarkdown = (text: string) =>
    MarkdownComponent ? (
      <MarkdownComponent source={text} />
    ) : (
      <div {...stylex.props(styles.preformat)}>{text}</div>
    );

  return (
    <div {...stylex.props(styles.readCard)}>
      <div {...stylex.props(styles.readHeader)}>
        <div>
          <p {...stylex.props(styles.muted)}>{t('retrospective.participantCount')}</p>
          <p {...stylex.props(styles.participantCount)}>{retrospective.participantCount}</p>
        </div>
        <div {...stylex.props(styles.readActions)}>
          <Button type="button" variant="secondary" onClick={onEdit} disabled={isDeleting}>
            {t('common.edit')}
          </Button>
          <Button type="button" variant="danger" onClick={onDelete} disabled={isDeleting}>
            {t('common.delete')}
          </Button>
        </div>
      </div>

      <div>
        <h3 {...stylex.props(styles.subHeading)}>{t('retrospective.summary')}</h3>
        <div className="markdown-content">{renderMarkdown(retrospective.summary)}</div>
      </div>

      {retrospective.wentWell ? (
        <div>
          <h3 {...stylex.props(styles.subHeading)}>{t('retrospective.wentWell')}</h3>
          <div className="markdown-content">{renderMarkdown(retrospective.wentWell)}</div>
        </div>
      ) : null}

      {retrospective.improvements ? (
        <div>
          <h3 {...stylex.props(styles.subHeading)}>{t('retrospective.improvements')}</h3>
          <div className="markdown-content">{renderMarkdown(retrospective.improvements)}</div>
        </div>
      ) : null}
    </div>
  );
}

type RetrospectiveFormProps = {
  retrospective: SerializedRetrospective | null;
  fieldErrors: Record<string, string>;
  isSubmitting: boolean;
  onCancel: () => void;
};

function RetrospectiveForm({
  retrospective,
  fieldErrors,
  isSubmitting,
  onCancel,
}: RetrospectiveFormProps) {
  const { t } = useTranslation();
  const [MDEditorComponent, setMDEditorComponent] = useState<typeof MDEditor | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    import('@uiw/react-md-editor').then(mod => {
      setMDEditorComponent(() => mod.default);
    });
  }, []);

  const {
    register,
    control,
    formState: { errors },
    setError,
  } = useForm<RetrospectiveFormInput>({
    resolver: zodResolver(retrospectiveFormSchema),
    values: {
      participantCount: retrospective ? String(retrospective.participantCount) : '',
      summary: retrospective?.summary ?? '',
      wentWell: retrospective?.wentWell ?? '',
      improvements: retrospective?.improvements ?? '',
    },
  });

  useEffect(() => {
    Object.entries(fieldErrors).forEach(([field, message]) => {
      setError(field as keyof RetrospectiveFormInput, { type: 'server', message });
    });
  }, [fieldErrors, setError]);

  const intent = retrospective ? 'retrospective-update' : 'retrospective-create';
  const submitLabel = retrospective ? t('common.save') : t('retrospective.add');

  return (
    <Form method="post" {...stylex.props(styles.formCard)}>
      <input type="hidden" name="intent" value={intent} />
      {retrospective ? (
        <input type="hidden" name="retrospectiveId" value={retrospective.id} />
      ) : null}

      <div>
        <label htmlFor="participantCount" {...stylex.props(styles.fieldLabel)}>
          {t('retrospective.participantCount')}
        </label>
        <input
          type="number"
          id="participantCount"
          min={0}
          max={100}
          step={1}
          {...register('participantCount')}
          {...stylex.props(styles.input, styles.inputNarrow)}
        />
        {errors.participantCount ? (
          <p {...stylex.props(styles.errorText)}>{errors.participantCount.message}</p>
        ) : null}
      </div>

      <div>
        <label htmlFor="summary" {...stylex.props(styles.fieldLabel, styles.fieldLabelWithGap)}>
          {t('retrospective.summary')}
        </label>
        <Controller
          name="summary"
          control={control}
          render={({ field: { onChange, value } }) => (
            <>
              <div key={mounted ? 'editor-summary' : 'textarea-summary'}>
                {mounted && MDEditorComponent ? (
                  <MDEditorComponent
                    value={value ?? ''}
                    onChange={val => onChange(val ?? '')}
                    preview="edit"
                    height={200}
                  />
                ) : (
                  <textarea
                    id="summary"
                    rows={4}
                    value={value ?? ''}
                    onChange={e => onChange(e.target.value)}
                    {...stylex.props(styles.input)}
                  />
                )}
              </div>
              <input type="hidden" name="summary" value={value ?? ''} />
            </>
          )}
        />
        {errors.summary ? (
          <p {...stylex.props(styles.errorText)}>{errors.summary.message}</p>
        ) : null}
      </div>

      <div>
        <label htmlFor="wentWell" {...stylex.props(styles.fieldLabel, styles.fieldLabelWithGap)}>
          {t('retrospective.wentWell')}
        </label>
        <Controller
          name="wentWell"
          control={control}
          render={({ field: { onChange, value } }) => (
            <>
              <div key={mounted ? 'editor-wentWell' : 'textarea-wentWell'}>
                {mounted && MDEditorComponent ? (
                  <MDEditorComponent
                    value={value ?? ''}
                    onChange={val => onChange(val ?? '')}
                    preview="edit"
                    height={200}
                  />
                ) : (
                  <textarea
                    id="wentWell"
                    rows={4}
                    value={value ?? ''}
                    onChange={e => onChange(e.target.value)}
                    {...stylex.props(styles.input)}
                  />
                )}
              </div>
              <input type="hidden" name="wentWell" value={value ?? ''} />
            </>
          )}
        />
        {errors.wentWell ? (
          <p {...stylex.props(styles.errorText)}>{errors.wentWell.message}</p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor="improvements"
          {...stylex.props(styles.fieldLabel, styles.fieldLabelWithGap)}
        >
          {t('retrospective.improvements')}
        </label>
        <Controller
          name="improvements"
          control={control}
          render={({ field: { onChange, value } }) => (
            <>
              <div key={mounted ? 'editor-improvements' : 'textarea-improvements'}>
                {mounted && MDEditorComponent ? (
                  <MDEditorComponent
                    value={value ?? ''}
                    onChange={val => onChange(val ?? '')}
                    preview="edit"
                    height={200}
                  />
                ) : (
                  <textarea
                    id="improvements"
                    rows={4}
                    value={value ?? ''}
                    onChange={e => onChange(e.target.value)}
                    {...stylex.props(styles.input)}
                  />
                )}
              </div>
              <input type="hidden" name="improvements" value={value ?? ''} />
            </>
          )}
        />
        {errors.improvements ? (
          <p {...stylex.props(styles.errorText)}>{errors.improvements.message}</p>
        ) : null}
      </div>

      <div {...stylex.props(styles.formActions)}>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </Form>
  );
}

type DeleteDialogProps = {
  retrospectiveId: string;
  isDeleting: boolean;
  onCancel: () => void;
};

function DeleteDialog({ retrospectiveId, isDeleting, onCancel }: DeleteDialogProps) {
  const { t } = useTranslation();
  return (
    <div {...stylex.props(styles.modalOverlay)}>
      <div {...stylex.props(styles.modal)}>
        <h3 {...stylex.props(styles.modalTitle)}>{t('retrospective.deleteTitle')}</h3>
        <p {...stylex.props(styles.modalBody)}>{t('retrospective.deleteConfirm')}</p>
        <div {...stylex.props(styles.modalActions)}>
          <Button type="button" variant="secondary" onClick={onCancel} disabled={isDeleting}>
            {t('common.cancel')}
          </Button>
          <Form method="post">
            <input type="hidden" name="intent" value="retrospective-delete" />
            <input type="hidden" name="retrospectiveId" value={retrospectiveId} />
            <Button type="submit" variant="danger" disabled={isDeleting}>
              {t('common.delete')}
            </Button>
          </Form>
        </div>
      </div>
    </div>
  );
}

const styles = stylex.create({
  section: {
    marginTop: '2.5rem',
    borderTopWidth: 1,
    borderTopStyle: 'solid',
    borderTopColor: color.borderLight,
    paddingTop: spacing.xl,
  },
  heading: {
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.md,
  },
  formError: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.dangerBorder,
    backgroundColor: color.dangerBg,
    padding: '12px',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.dangerText,
  },
  emptyCard: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: color.borderDefault,
    padding: spacing.lg,
    textAlign: 'center',
  },
  emptyHint: {
    color: color.textMuted,
    marginBottom: spacing.md,
  },
  readCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderLight,
    backgroundColor: color.bgPrimary,
    padding: spacing.lg,
  },
  readHeader: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  muted: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textFaint,
  },
  participantCount: {
    fontSize: fontSize['3xl'],
    lineHeight: lineHeight['3xl'],
    fontWeight: fontWeight.semibold,
  },
  readActions: {
    display: 'flex',
    gap: spacing.sm,
  },
  subHeading: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.semibold,
    color: color.textSecondary,
    marginBottom: spacing.sm,
  },
  preformat: {
    whiteSpace: 'pre-line',
  },
  formCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderLight,
    backgroundColor: color.bgPrimary,
    padding: spacing.lg,
  },
  fieldLabel: {
    display: 'block',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    color: color.textSecondary,
  },
  fieldLabelWithGap: {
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
  inputNarrow: {
    width: '8rem',
  },
  errorText: {
    marginTop: '4px',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textDanger,
  },
  formActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: spacing.sm,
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
