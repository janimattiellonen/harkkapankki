import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { Form, Link, useSubmit } from 'react-router';
import type { PractiseLength, SelectedItem, Section } from '~/types';
import { PractiseSessionLengthSelector } from '~/components/PractiseSessionLengthSelector';
import { PractiseSessionSection } from '~/components/PractiseSessionSection';
import { PractiseSessionSummary } from '~/components/PractiseSessionSummary';
import { Button } from '~/components/Button';
import { useTranslation } from 'react-i18next';
import { utcToHelsinkiDateString, utcToHelsinkiTimeString } from '~/utils/timezone';
import { color } from '~/styles/tokens.stylex';
import {
  borderRadius,
  breakpoints,
  fontSize,
  fontWeight,
  lineHeight,
  spacing,
} from '~/styles/constants.stylex';
import { focusRing } from '~/styles/focusRing';

type PracticeSessionData = {
  id: string;
  name: string | null;
  description: string | null;
  sessionLength: number;
  scheduledAt: Date | string | null;
  season: { slug: string; name: string } | null;
  sectionItems: Array<{
    id: string;
    order: number;
    section: {
      id: string;
    };
    exerciseType: {
      id: string;
      translations: Array<{ name: string }>;
    };
    exercise?: {
      id: string;
      name: string;
    } | null;
  }>;
};

type EditPractiseSessionPageProps = {
  session: PracticeSessionData;
  sections: Section[];
  serverErrors?: Record<string, string>;
};

function scheduledAtToInputs(value: Date | string | null): { date: string; time: string } {
  if (!value) {
    return { date: '', time: '' };
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    return { date: '', time: '' };
  }
  return { date: utcToHelsinkiDateString(d), time: utcToHelsinkiTimeString(d) };
}

export default function EditPractiseSessionPage({
  session,
  sections,
  serverErrors,
}: EditPractiseSessionPageProps) {
  const { t } = useTranslation();
  const submit = useSubmit();
  const initialSelectedItems: SelectedItem[] = session.sectionItems.map(item => ({
    sectionId: item.section.id,
    itemValue: item.exerciseType.id,
    ...(item.exercise && {
      exerciseId: item.exercise.id,
      exerciseLabel: item.exercise.name,
    }),
  }));

  const [practiseLength, setPractiseLength] = useState<PractiseLength>(
    session.sessionLength as PractiseLength
  );
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>(initialSelectedItems);
  const [name, setName] = useState<string>(session.name || '');
  const [description, setDescription] = useState<string>(session.description || '');
  const initialScheduled = scheduledAtToInputs(session.scheduledAt);
  const [scheduledDate, setScheduledDate] = useState<string>(initialScheduled.date);
  const [scheduledTime, setScheduledTime] = useState<string>(initialScheduled.time);
  const [errors, setErrors] = useState<{ name?: string; items?: string }>({});
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const getSectionDuration = (section: Section): number => {
    return typeof section.duration === 'number'
      ? section.duration
      : section.duration[practiseLength];
  };

  const calculateTotalTime = (): number => {
    return sections.reduce((total, section) => {
      const hasSelectedItems = selectedItems.some(item => item.sectionId === section.id);
      return hasSelectedItems ? total + getSectionDuration(section) : total;
    }, 0);
  };

  const getSectionSelectedItems = (sectionId: string): SelectedItem[] => {
    return selectedItems.filter(item => item.sectionId === sectionId);
  };

  const handleAddItem = (item: SelectedItem) => {
    setSelectedItems(prev => [...prev, item]);
  };

  const handleRemoveItem = (sectionId: string, itemValue: string, exerciseId?: string) => {
    setSelectedItems(prev =>
      prev.filter(item => {
        if (item.sectionId !== sectionId) {
          return true;
        }
        if (item.itemValue !== itemValue) {
          return true;
        }
        if (exerciseId) {
          return item.exerciseId !== exerciseId;
        }
        return false;
      })
    );
  };

  const totalAllocated = calculateTotalTime();
  const itemsError = errors.items ?? (serverErrors && Object.values(serverErrors)[0]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const newErrors: { name?: string; items?: string } = {};

    if (!name.trim()) {
      newErrors.name = t('sessions.sessionNameRequired');
    }

    if (selectedItems.length === 0) {
      newErrors.items = t('sessions.selectAtLeastOne');
    }

    if (Object.keys(newErrors).length > 0) {
      e.preventDefault();
      setErrors(newErrors);
      return;
    }

    setErrors({});
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = () => {
    setShowDeleteDialog(false);
    submit({ intent: 'delete' }, { method: 'post' });
  };

  const handleDeleteCancel = () => {
    setShowDeleteDialog(false);
  };

  return (
    <div {...stylex.props(styles.page)}>
      <h1 {...stylex.props(styles.title)}>{t('sessions.edit')}</h1>

      <Form method="post" onSubmit={handleSubmit}>
        {session.season && (
          <div {...stylex.props(styles.seasonBanner)}>
            {t('sessions.partOfSeason')}{' '}
            <Link to={`/seasons/${session.season.slug}`} {...stylex.props(styles.bannerLink)}>
              {session.season.name}
            </Link>
          </div>
        )}

        <div {...stylex.props(styles.fields)}>
          <div>
            <label htmlFor="name" {...stylex.props(styles.fieldLabel)}>
              {t('sessions.sessionName')} <span {...stylex.props(styles.required)}>*</span>
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={name}
              onChange={e => setName(e.target.value)}
              {...stylex.props(
                styles.input,
                Boolean(errors.name) && styles.inputError,
                focusRing.ring
              )}
              placeholder={t('sessions.sessionPlaceholder')}
            />
            {errors.name && <p {...stylex.props(styles.errorText)}>{errors.name}</p>}
          </div>
          <div>
            <label htmlFor="description" {...stylex.props(styles.fieldLabel)}>
              {t('sessions.descriptionOptional')}
            </label>
            <textarea
              id="description"
              name="description"
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={3}
              {...stylex.props(styles.input, focusRing.ring)}
              placeholder={t('sessions.descriptionPlaceholder')}
            />
          </div>
          <div {...stylex.props(styles.gridTwo)}>
            <div>
              <label htmlFor="scheduledDate" {...stylex.props(styles.fieldLabel)}>
                {t('sessions.scheduledDateOptional')}
              </label>
              <input
                type="date"
                id="scheduledDate"
                name="scheduledDate"
                value={scheduledDate}
                onChange={e => setScheduledDate(e.target.value)}
                {...stylex.props(styles.input, focusRing.ring)}
              />
            </div>
            <div>
              <label htmlFor="scheduledTime" {...stylex.props(styles.fieldLabel)}>
                {t('sessions.scheduledTimeOptional')}
              </label>
              <input
                type="time"
                id="scheduledTime"
                name="scheduledTime"
                value={scheduledTime}
                onChange={e => setScheduledTime(e.target.value)}
                {...stylex.props(styles.input, focusRing.ring)}
              />
            </div>
          </div>
        </div>

        <PractiseSessionLengthSelector
          selectedLength={practiseLength}
          onLengthChange={setPractiseLength}
        />

        <input type="hidden" name="sessionLength" value={practiseLength} />
        <input type="hidden" name="selectedItems" value={JSON.stringify(selectedItems)} />

        <div {...stylex.props(styles.layout)}>
          <div {...stylex.props(styles.sectionsCol)}>
            {sections.map(section => (
              <PractiseSessionSection
                key={section.id}
                section={section}
                practiseLength={practiseLength}
                selectedItems={getSectionSelectedItems(section.id)}
                onAddItem={handleAddItem}
                onRemoveItem={(itemValue, exerciseId) =>
                  handleRemoveItem(section.id, itemValue, exerciseId)
                }
              />
            ))}
          </div>

          <div {...stylex.props(styles.summaryCol)}>
            <div {...stylex.props(styles.summarySticky)}>
              <PractiseSessionSummary
                practiseLength={practiseLength}
                totalAllocated={totalAllocated}
              />
            </div>
          </div>
        </div>

        <div {...stylex.props(styles.saveSection)}>
          {itemsError && <p {...stylex.props(styles.itemsError)}>{itemsError}</p>}
          <div {...stylex.props(styles.bottomActions)}>
            <Button type="button" variant="danger" onClick={handleDeleteClick}>
              {t('sessions.delete')}
            </Button>
            <Button type="submit">{t('sessions.update')}</Button>
          </div>
        </div>
      </Form>

      {showDeleteDialog && (
        <div {...stylex.props(styles.modalOverlay)}>
          <div {...stylex.props(styles.modal)}>
            <h2 {...stylex.props(styles.modalTitle)}>{t('sessions.delete')}</h2>
            <p {...stylex.props(styles.modalBody)}>{t('sessions.deleteConfirm')}</p>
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
    maxWidth: '56rem',
    padding: spacing.lg,
  },
  title: {
    marginBottom: spacing.lg,
    fontSize: fontSize['3xl'],
    lineHeight: lineHeight['3xl'],
    fontWeight: fontWeight.bold,
  },
  seasonBanner: {
    marginBottom: spacing.lg,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.infoBorder,
    backgroundColor: color.infoBg,
    padding: '12px',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.infoText,
  },
  bannerLink: {
    fontWeight: fontWeight.semibold,
    textDecoration: 'underline',
    color: {
      default: 'inherit',
      ':hover': color.infoTextHover,
    },
  },
  fields: {
    marginBottom: spacing.lg,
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
    marginBottom: '4px',
  },
  required: {
    color: color.textRequired,
  },
  input: {
    width: '100%',
    paddingInline: '12px',
    paddingBlock: spacing.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderDefault,
    borderRadius: borderRadius.md,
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
  gridTwo: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'repeat(1, minmax(0, 1fr))',
      [breakpoints.sm]: 'repeat(2, minmax(0, 1fr))',
    },
    gap: spacing.md,
  },
  layout: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'repeat(1, minmax(0, 1fr))',
      [breakpoints.lg]: 'repeat(3, minmax(0, 1fr))',
    },
    gap: spacing.lg,
  },
  sectionsCol: {
    gridColumn: {
      default: 'auto',
      [breakpoints.lg]: 'span 2 / span 2',
    },
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.md,
  },
  summaryCol: {
    gridColumn: {
      default: 'auto',
      [breakpoints.lg]: 'span 1 / span 1',
    },
  },
  summarySticky: {
    position: 'sticky',
    top: spacing.lg,
  },
  saveSection: {
    marginTop: spacing.lg,
  },
  itemsError: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textDanger,
    marginBottom: spacing.sm,
  },
  bottomActions: {
    display: 'flex',
    justifyContent: 'space-between',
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
