import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import ExercisePreviewPanel from '~/components/ExercisePreviewPanel';
import { RetrospectiveSection } from '~/components/RetrospectiveSection';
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

type SectionItem = {
  id: string;
  order: number;
  section: {
    id: string;
    slug: string;
    translations: Array<{
      name: string;
    }>;
  };
  exerciseType: {
    id: string;
    translations: Array<{
      name: string;
    }>;
  };
  exercise?: {
    id: string;
    name: string;
    slug: string;
  } | null;
};

type Retrospective = {
  id: string;
  participantCount: number;
  summary: string;
  wentWell: string | null;
  improvements: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
};

type PracticeSessionData = {
  id: string;
  name: string | null;
  description: string | null;
  sessionLength: number;
  scheduledAt: Date | string | null;
  season: { slug: string; name: string } | null;
  createdAt: Date;
  updatedAt: Date;
  sectionItems: SectionItem[];
  retrospective?: Retrospective | null;
};

type RetrospectiveActionData = {
  intent: string | null;
  fieldErrors: Record<string, string>;
  formError?: string;
};

type PractiseSessionDetailProps = {
  session: PracticeSessionData;
  actionData?: RetrospectiveActionData;
};

type ExerciseLinkProps = {
  slug: string;
  name: string;
  onPreview: (slug: string) => void;
  isActive: boolean;
  previewLabel: string;
};

function ExerciseLink({ slug, name, onPreview, isActive, previewLabel }: ExerciseLinkProps) {
  return (
    <span {...stylex.props(styles.exerciseLinkWrap)}>
      <Link
        to={`/exercises/${slug}`}
        target="_blank"
        rel="noopener noreferrer"
        {...stylex.props(styles.exerciseLink)}
      >
        {name}
      </Link>
      <button
        type="button"
        onClick={() => onPreview(slug)}
        aria-label={previewLabel}
        aria-pressed={isActive}
        title={previewLabel}
        {...stylex.props(
          styles.previewButton,
          isActive && styles.previewButtonActive,
          focusRing.ring
        )}
      >
        <svg {...stylex.props(styles.iconSm)} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 6a2 2 0 012-2h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6zM14 4v16"
          />
        </svg>
      </button>
    </span>
  );
}

export default function PractiseSessionDetail({ session, actionData }: PractiseSessionDetailProps) {
  const { t } = useTranslation();
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  const formatDate = (dateString: Date | string, locale: string = 'fi-FI') => {
    return new Date(dateString).toLocaleDateString(locale);
  };

  const previewLabel = t('sessions.previewExercise');

  const itemsBySection = session.sectionItems.reduce(
    (acc, item) => {
      const sectionId = item.section.id;
      if (!acc[sectionId]) {
        acc[sectionId] = {
          section: item.section,
          items: [],
        };
      }
      acc[sectionId].items.push(item);
      return acc;
    },
    {} as Record<string, { section: SectionItem['section']; items: SectionItem[] }>
  );

  const sections = Object.values(itemsBySection);

  return (
    <div {...stylex.props(styles.page)}>
      <div {...stylex.props(styles.headerWrap)}>
        <Link
          to={session.season ? `/seasons/${session.season.slug}` : '/practise-sessions'}
          {...stylex.props(styles.backLink)}
        >
          <svg
            {...stylex.props(styles.iconSm, styles.iconSpacerSm)}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
          {session.season
            ? t('sessions.backToSeason', { name: session.season.name })
            : t('sessions.backToSessions')}
        </Link>
        <div {...stylex.props(styles.titleRow)}>
          <h1 {...stylex.props(styles.title)}>{session.name || t('sessions.untitledSession')}</h1>
          <Link
            to={`/practise-sessions/${session.id}/edit`}
            {...stylex.props(styles.editLink, focusRing.ringOffset)}
          >
            {t('sessions.editSession')}
          </Link>
        </div>
        <div {...stylex.props(styles.metaRow)}>
          <div {...stylex.props(styles.metaItem)}>
            <svg
              {...stylex.props(styles.iconLg, styles.iconSpacerSm)}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            {t('sessions.created')}: {formatDate(session.createdAt)}
          </div>
          <div {...stylex.props(styles.metaItem)}>
            <svg
              {...stylex.props(styles.iconLg, styles.iconSpacerSm)}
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
            {session.sessionLength} {t('common.minutes')}
          </div>
          {session.scheduledAt && (
            <div {...stylex.props(styles.metaItem)}>
              <svg
                {...stylex.props(styles.iconLg, styles.iconSpacerSm)}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              {t('sessions.scheduled')}:{' '}
              {new Date(session.scheduledAt).toLocaleString('fi-FI', {
                dateStyle: 'short',
                timeStyle: 'short',
              })}
            </div>
          )}
        </div>
      </div>

      {session.description && (
        <div {...stylex.props(styles.descriptionCard)}>
          <h2 {...stylex.props(styles.descriptionLabel)}>{t('sessions.description')}</h2>
          <p {...stylex.props(styles.descriptionText)}>{session.description}</p>
        </div>
      )}

      <div {...stylex.props(selectedSlug ? styles.layoutSplit : styles.layoutFull)}>
        <div {...stylex.props(selectedSlug ? styles.colHalf : styles.colFull)}>
          <div {...stylex.props(styles.planStack)}>
            <h2 {...stylex.props(styles.planHeading)}>{t('sessions.sessionPlan')}</h2>
            {sections.length === 0 ? (
              <p {...stylex.props(styles.muted)}>{t('sessions.noExercisesAdded')}</p>
            ) : (
              sections.map(({ section, items }) => (
                <div key={section.id} {...stylex.props(styles.sectionCard)}>
                  <h3 {...stylex.props(styles.sectionHeading)}>
                    {section.translations[0]?.name || section.slug}
                  </h3>
                  <ul {...stylex.props(styles.itemList)}>
                    {(() => {
                      const groupedByType: Array<{
                        typeName: string;
                        items: SectionItem[];
                      }> = [];
                      for (const item of items) {
                        const typeName =
                          item.exerciseType.translations[0]?.name || item.exerciseType.id;
                        const existing = groupedByType.find(g => g.typeName === typeName);
                        if (existing) {
                          existing.items.push(item);
                        } else {
                          groupedByType.push({ typeName, items: [item] });
                        }
                      }

                      return groupedByType.map(group => {
                        const exercisesInGroup = group.items.filter(i => i.exercise);

                        if (exercisesInGroup.length === 0) {
                          return group.items.map(item => (
                            <li key={item.id} {...stylex.props(styles.itemRow)}>
                              <span {...stylex.props(styles.orderBadge)}>{item.order}</span>
                              <span {...stylex.props(styles.itemText)}>{group.typeName}</span>
                            </li>
                          ));
                        }

                        if (
                          exercisesInGroup.length === 1 &&
                          exercisesInGroup[0].exercise!.name === group.typeName
                        ) {
                          const single = exercisesInGroup[0];
                          return (
                            <li key={single.id} {...stylex.props(styles.itemRow)}>
                              <span {...stylex.props(styles.orderBadge)}>{single.order}</span>
                              <ExerciseLink
                                slug={single.exercise!.slug}
                                name={group.typeName}
                                onPreview={setSelectedSlug}
                                isActive={selectedSlug === single.exercise!.slug}
                                previewLabel={previewLabel}
                              />
                            </li>
                          );
                        }

                        return (
                          <li key={group.typeName} {...stylex.props(styles.groupRow)}>
                            <div {...stylex.props(styles.groupHeading)}>{group.typeName}</div>
                            <ul {...stylex.props(styles.subList)}>
                              {exercisesInGroup.map(item => (
                                <li key={item.id} {...stylex.props(styles.subItem)}>
                                  <span {...stylex.props(styles.orderBadgeSmall)}>
                                    {item.order}
                                  </span>
                                  <ExerciseLink
                                    slug={item.exercise!.slug}
                                    name={item.exercise!.name}
                                    onPreview={setSelectedSlug}
                                    isActive={selectedSlug === item.exercise!.slug}
                                    previewLabel={previewLabel}
                                  />
                                </li>
                              ))}
                            </ul>
                          </li>
                        );
                      });
                    })()}
                  </ul>
                </div>
              ))
            )}
          </div>
        </div>

        {selectedSlug && (
          <aside {...stylex.props(styles.previewAside)}>
            <ExercisePreviewPanel
              key={selectedSlug}
              slug={selectedSlug}
              onClose={() => setSelectedSlug(null)}
            />
          </aside>
        )}
      </div>

      <RetrospectiveSection retrospective={session.retrospective ?? null} actionData={actionData} />
    </div>
  );
}

const styles = stylex.create({
  page: {
    padding: spacing.lg,
  },
  headerWrap: {
    marginBottom: spacing.lg,
  },
  backLink: {
    color: {
      default: color.textAccent,
      ':hover': color.textAccentHover,
    },
    marginBottom: spacing.md,
    display: 'inline-flex',
    alignItems: 'center',
    textDecoration: 'none',
  },
  titleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: spacing.sm,
  },
  title: {
    fontSize: fontSize['3xl'],
    lineHeight: lineHeight['3xl'],
    fontWeight: fontWeight.bold,
  },
  editLink: {
    display: 'inline-flex',
    alignItems: 'center',
    paddingInline: spacing.md,
    paddingBlock: spacing.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: 'transparent',
    borderRadius: borderRadius.md,
    boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    color: color.buttonPrimaryColor,
    backgroundColor: {
      default: color.buttonPrimaryBg,
      ':hover': color.buttonPrimaryBgHover,
    },
    textDecoration: 'none',
  },
  metaRow: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textMuted,
  },
  metaItem: {
    display: 'flex',
    alignItems: 'center',
  },
  iconSm: {
    width: '1rem',
    height: '1rem',
  },
  iconLg: {
    width: '1.25rem',
    height: '1.25rem',
  },
  iconSpacerSm: {
    marginRight: '4px',
  },
  descriptionCard: {
    marginBottom: spacing.lg,
    padding: spacing.md,
    backgroundColor: color.bgSecondary,
    borderRadius: borderRadius.lg,
  },
  descriptionLabel: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.semibold,
    color: color.textSecondary,
    marginBottom: spacing.sm,
  },
  descriptionText: {
    color: color.textSecondary,
    whiteSpace: 'pre-wrap',
  },
  layoutSplit: {
    display: 'flex',
    flexDirection: {
      default: 'column',
      [breakpoints.lg]: 'row',
    },
    gap: {
      default: 0,
      [breakpoints.lg]: spacing.lg,
    },
  },
  layoutFull: {},
  colHalf: {
    width: {
      default: '100%',
      [breakpoints.lg]: '50%',
    },
    flexShrink: {
      default: 1,
      [breakpoints.lg]: 0,
    },
  },
  colFull: {
    width: '100%',
  },
  planStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.lg,
  },
  planHeading: {
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
    fontWeight: fontWeight.semibold,
  },
  muted: {
    color: color.textFaint,
  },
  sectionCard: {
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderLight,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  sectionHeading: {
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
    fontWeight: fontWeight.semibold,
    marginBottom: '12px',
  },
  itemList: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.sm,
    listStyle: 'none',
    padding: 0,
    margin: 0,
  },
  itemRow: {
    display: 'flex',
    alignItems: 'flex-start',
    padding: '12px',
    backgroundColor: color.bgSecondary,
    borderRadius: borderRadius.md,
  },
  orderBadge: {
    flexShrink: 0,
    width: '1.5rem',
    height: '1.5rem',
    backgroundColor: color.accentBadgeBg,
    color: color.textAccent,
    borderRadius: borderRadius.full,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    marginRight: '12px',
  },
  itemText: {
    color: color.textSecondary,
  },
  groupRow: {
    padding: '12px',
    backgroundColor: color.bgSecondary,
    borderRadius: borderRadius.md,
  },
  groupHeading: {
    fontWeight: fontWeight.medium,
    color: color.textSecondary,
    marginBottom: spacing.sm,
  },
  subList: {
    marginLeft: spacing.md,
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    listStyle: 'none',
    padding: 0,
  },
  subItem: {
    display: 'flex',
    alignItems: 'flex-start',
  },
  orderBadgeSmall: {
    flexShrink: 0,
    width: '1.25rem',
    height: '1.25rem',
    backgroundColor: color.accentBadgeBg,
    color: color.textAccent,
    borderRadius: borderRadius.full,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    fontWeight: fontWeight.medium,
    marginRight: spacing.sm,
  },
  exerciseLinkWrap: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
  },
  exerciseLink: {
    color: {
      default: color.textAccent,
      ':hover': color.textAccentHover,
    },
    textDecoration: {
      default: 'none',
      ':hover': 'underline',
    },
  },
  previewButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '1.25rem',
    height: '1.25rem',
    borderRadius: borderRadius.sm,
    color: {
      default: color.iconMuted,
      ':hover': color.textAccent,
    },
    backgroundColor: {
      default: 'transparent',
      ':hover': color.accentBg,
    },
    borderWidth: 0,
    borderStyle: 'none',
    cursor: 'pointer',
    outlineStyle: {
      default: 'none',
      ':focus-visible': 'solid',
    },
    outlineWidth: {
      default: 0,
      ':focus-visible': 2,
    },
    outlineColor: color.accentBorder,
  },
  previewButtonActive: {
    color: color.textAccent,
    backgroundColor: color.accentBg,
  },
  previewAside: {
    marginTop: {
      default: spacing.lg,
      [breakpoints.lg]: 0,
    },
    width: {
      default: '100%',
      [breakpoints.lg]: '50%',
    },
    flexShrink: {
      default: 1,
      [breakpoints.lg]: 0,
    },
    position: {
      default: 'static',
      [breakpoints.lg]: 'sticky',
    },
    top: {
      default: 'auto',
      [breakpoints.lg]: spacing.md,
    },
    alignSelf: {
      default: 'auto',
      [breakpoints.lg]: 'flex-start',
    },
    maxHeight: {
      default: 'none',
      [breakpoints.lg]: 'calc(100vh - 2rem)',
    },
    overflowY: {
      default: 'visible',
      [breakpoints.lg]: 'auto',
    },
  },
});
