import { useState, useEffect } from 'react';
import * as stylex from '@stylexjs/stylex';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import { focusRing } from '~/styles/focusRing';
import { Link, useNavigation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ExerciseFilters as ExerciseFiltersComponent } from '~/components/ExerciseFilters';
import { Button } from '~/components/Button';
import { useExerciseFilters } from '~/hooks/useExerciseFilters';
import type { ExerciseWithTypePath } from '~/services/exercises.server';
import type { ExerciseTypeOption } from '~/types';

type ExerciseData = Omit<ExerciseWithTypePath, 'createdAt' | 'updatedAt'> & {
  createdAt: Date;
  updatedAt: Date;
};

type ExercisesListPageProps = {
  exercises: ExerciseData[];
  exerciseTypes: ExerciseTypeOption[];
  deleted?: boolean;
};

export default function ExercisesListPage({
  exercises,
  exerciseTypes,
  deleted,
}: ExercisesListPageProps) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const navigate = useNavigate();
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);

  useEffect(() => {
    if (deleted) {
      setShowDeleteSuccess(true);
      navigate('/exercises', { replace: true });
    }
  }, [deleted, navigate]);

  const {
    searchTerm,
    setSearchTerm,
    selectedTypeIds,
    toggleExerciseType,
    clearFilters,
    hasActiveFilters,
    isParentSelected,
    isParentIndeterminate,
  } = useExerciseFilters({ exerciseTypes });

  const formatDate = (dateString: Date | string, locale: string = 'fi-FI') => {
    return new Date(dateString).toLocaleDateString(locale);
  };

  const isNavigating = navigation.state === 'loading';

  return (
    <div {...stylex.props(styles.page)}>
      <div {...stylex.props(styles.header)}>
        <h1 {...stylex.props(styles.title)}>{t('exercises.title')}</h1>
        <Link to="/exercises/new" {...stylex.props(styles.primaryLink, focusRing.ringOffset)}>
          {t('exercises.new')}
        </Link>
      </div>

      {showDeleteSuccess && (
        <div {...stylex.props(styles.successBanner)}>
          <div {...stylex.props(styles.successInner)}>
            <p {...stylex.props(styles.successText)}>{t('exercises.deleteSuccess')}</p>
            <Button
              variant="icon"
              onClick={() => setShowDeleteSuccess(false)}
              aria-label="Dismiss"
              style={styles.dismiss}
            >
              <svg {...stylex.props(styles.iconLg)} fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </Button>
          </div>
        </div>
      )}

      <ExerciseFiltersComponent
        exerciseTypes={exerciseTypes}
        searchTerm={searchTerm}
        selectedTypeIds={selectedTypeIds}
        onSearchChange={setSearchTerm}
        onTypeToggle={toggleExerciseType}
        onClearFilters={clearFilters}
        isParentSelected={isParentSelected}
        isParentIndeterminate={isParentIndeterminate}
        hasActiveFilters={hasActiveFilters}
      />

      <div {...stylex.props(styles.relative)}>
        {isNavigating && (
          <div {...stylex.props(styles.spinnerOverlay)}>
            <svg
              {...stylex.props(styles.spinner)}
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                {...stylex.props(styles.spinnerCircle)}
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                {...stylex.props(styles.spinnerPath)}
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          </div>
        )}

        {exercises.length === 0 ? (
          <div {...stylex.props(styles.emptyCard)}>
            <svg
              {...stylex.props(styles.emptyIcon)}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <h3 {...stylex.props(styles.emptyTitle)}>{t('exercises.noExercisesFound')}</h3>
            <p {...stylex.props(styles.emptyHint)}>{t('exercises.adjustFilters')}</p>
            {hasActiveFilters && (
              <div {...stylex.props(styles.emptyAction)}>
                <Button type="button" onClick={clearFilters}>
                  {t('exercises.clearAllFilters')}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div {...stylex.props(styles.grid)}>
            {exercises.map((exercise: ExerciseData) => (
              <Link key={exercise.id} to={exercise.slug} {...stylex.props(styles.exerciseCard)}>
                <div {...stylex.props(styles.cardRow)}>
                  <div {...stylex.props(styles.thumb)}>
                    {exercise.image ? (
                      <img
                        src={exercise.image}
                        alt={exercise.name}
                        {...stylex.props(styles.thumbImage)}
                      />
                    ) : (
                      <div {...stylex.props(styles.thumbPlaceholder)} />
                    )}
                  </div>

                  <div {...stylex.props(styles.cardInner)}>
                    <div {...stylex.props(styles.cardMain)}>
                      <h2 {...stylex.props(styles.exerciseName)}>{exercise.name}</h2>
                      <p {...stylex.props(styles.dateText)}>
                        {formatDate(exercise.createdAt)}
                        {exercise.exerciseTypePath && <> - {exercise.exerciseTypePath}</>}
                      </p>
                      {exercise.description && (
                        <p {...stylex.props(styles.description)}>{exercise.description}</p>
                      )}
                    </div>
                    {exercise.duration > 0 && (
                      <div {...stylex.props(styles.metaRow)}>
                        <svg
                          {...stylex.props(styles.iconLg, styles.iconSpacer)}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        {exercise.duration} {t('exercises.min')}
                      </div>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = stylex.create({
  page: {
    padding: spacing.lg,
  },
  header: {
    marginBottom: spacing.lg,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight['2xl'],
    fontWeight: fontWeight.bold,
  },
  primaryLink: {
    paddingInline: spacing.md,
    paddingBlock: spacing.sm,
    backgroundColor: {
      default: color.buttonPrimaryBg,
      ':hover': color.buttonPrimaryBgHover,
    },
    color: color.buttonPrimaryColor,
    borderRadius: borderRadius.md,
    textDecoration: 'none',
  },
  successBanner: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: color.successBg,
    padding: spacing.md,
  },
  successInner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  successText: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.successText,
  },
  dismiss: {
    color: {
      default: color.textSuccess,
      ':hover': color.textSuccessHover,
    },
  },
  iconLg: {
    width: '1.25rem',
    height: '1.25rem',
  },
  iconSpacer: {
    marginRight: '4px',
  },
  relative: {
    position: 'relative',
  },
  spinnerOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    borderRadius: borderRadius.lg,
  },
  spinner: {
    height: '2rem',
    width: '2rem',
    color: color.textAccent,
    animationName: stylex.keyframes({
      from: { transform: 'rotate(0deg)' },
      to: { transform: 'rotate(360deg)' },
    }),
    animationDuration: '1s',
    animationIterationCount: 'infinite',
    animationTimingFunction: 'linear',
  },
  spinnerCircle: {
    opacity: 0.25,
  },
  spinnerPath: {
    opacity: 0.75,
  },
  emptyCard: {
    textAlign: 'center',
    paddingBlock: '3rem',
    backgroundColor: color.bgSecondary,
    borderRadius: borderRadius.lg,
  },
  emptyIcon: {
    marginInline: 'auto',
    height: '3rem',
    width: '3rem',
    color: color.iconMuted,
  },
  emptyTitle: {
    marginTop: spacing.sm,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    color: color.textPrimary,
  },
  emptyHint: {
    marginTop: '4px',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textFaint,
  },
  emptyAction: {
    marginTop: spacing.lg,
  },
  grid: {
    display: 'grid',
    gap: spacing.md,
  },
  exerciseCard: {
    display: 'block',
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: {
      default: color.borderLight,
      ':hover': color.accentBorder,
    },
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    boxShadow: {
      default: '0 0 transparent',
      ':hover': '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    },
    transitionProperty: 'border-color, box-shadow',
    transitionDuration: '150ms',
    textDecoration: 'none',
    color: 'inherit',
  },
  cardRow: {
    display: 'flex',
    gap: spacing.md,
    alignItems: 'center',
  },
  thumb: {
    flexShrink: 0,
    width: '5rem',
    height: '5rem',
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    backgroundColor: color.placeholderBg,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  thumbPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: color.placeholderBgStrong,
  },
  cardInner: {
    flex: 1,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    minWidth: 0,
  },
  cardMain: {
    flex: 1,
    minWidth: 0,
  },
  exerciseName: {
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
    fontWeight: fontWeight.semibold,
    color: color.textAccent,
  },
  dateText: {
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    color: color.textFaint,
    marginTop: '4px',
  },
  description: {
    color: color.textMuted,
    marginTop: spacing.sm,
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  },
  metaRow: {
    display: 'flex',
    alignItems: 'center',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textFaint,
    marginLeft: spacing.md,
    flexShrink: 0,
  },
});
