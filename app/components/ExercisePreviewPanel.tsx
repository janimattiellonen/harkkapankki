import * as stylex from '@stylexjs/stylex';
import { useEffect, useState } from 'react';
import { Link, useFetcher } from 'react-router';
import { useTranslation } from 'react-i18next';
import type MDEditor from '@uiw/react-md-editor';
import { rehypeYouTube } from '~/utils/rehype-youtube';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';

type PreviewExercise = {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  content: string;
  image?: string | null;
  youtubeVideo?: string | null;
  duration: number | null;
  exerciseTypePath?: string | null;
};

type FetcherData = {
  exercise: PreviewExercise;
};

type ExercisePreviewPanelProps = {
  slug: string;
  onClose: () => void;
};

export default function ExercisePreviewPanel({ slug, onClose }: ExercisePreviewPanelProps) {
  const { t } = useTranslation();
  const fetcher = useFetcher<FetcherData>();
  const [MarkdownComponent, setMarkdownComponent] = useState<typeof MDEditor.Markdown | null>(null);

  useEffect(() => {
    import('@uiw/react-md-editor').then(mod => {
      setMarkdownComponent(() => mod.default.Markdown);
    });
  }, []);

  useEffect(() => {
    fetcher.load(`/exercises/${slug}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const isLoading = fetcher.state === 'loading' || (!fetcher.data && !fetcher.state);
  const exercise = fetcher.data?.exercise;
  const loadFailed = fetcher.state === 'idle' && !fetcher.data;

  return (
    <div {...stylex.props(styles.card)}>
      <div {...stylex.props(styles.header)}>
        <h2 {...stylex.props(styles.title)}>{exercise?.name || t('common.loading')}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('sessions.closePreview')}
          {...stylex.props(styles.closeBtn)}
        >
          <svg
            {...stylex.props(styles.iconLg)}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      <div {...stylex.props(styles.body)}>
        {isLoading && !exercise && <p {...stylex.props(styles.muted)}>{t('common.loading')}</p>}

        {loadFailed && !exercise && (
          <p {...stylex.props(styles.danger)}>{t('exercises.notFound')}</p>
        )}

        {exercise && (
          <>
            {exercise.description && (
              <p {...stylex.props(styles.description)}>{exercise.description}</p>
            )}

            {exercise.image && (
              <div {...stylex.props(styles.imageWrap)}>
                <img src={exercise.image} alt={exercise.name} {...stylex.props(styles.image)} />
              </div>
            )}

            <div className="markdown-content markdown-content--spaced">
              {MarkdownComponent ? (
                <MarkdownComponent source={exercise.content} rehypePlugins={[rehypeYouTube]} />
              ) : (
                <div {...stylex.props(styles.preformat)}>{exercise.content}</div>
              )}
            </div>

            <div {...stylex.props(styles.metaList)}>
              {exercise.duration !== null && (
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
                  {t('exercises.durationInMinutes', { duration: exercise.duration })}
                </div>
              )}

              {exercise.exerciseTypePath && (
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
                      d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z"
                    />
                  </svg>
                  {t('exercises.type')}: {exercise.exerciseTypePath}
                </div>
              )}

              {exercise.youtubeVideo && (
                <a
                  href={exercise.youtubeVideo}
                  target="_blank"
                  rel="noopener noreferrer"
                  {...stylex.props(styles.link)}
                >
                  <svg
                    {...stylex.props(styles.iconLg, styles.iconSpacer)}
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                  {t('exercises.watchTutorial')}
                </a>
              )}
            </div>

            <div {...stylex.props(styles.footer)}>
              <Link
                to={`/exercises/${exercise.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                {...stylex.props(styles.linkSmall)}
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
                    d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                  />
                </svg>
                {t('sessions.openInNewTab')}
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const styles = stylex.create({
  card: {
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderLight,
    borderRadius: borderRadius.lg,
    backgroundColor: color.bgPrimary,
    boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
    borderBottomColor: color.borderLight,
    position: 'sticky',
    top: 0,
    backgroundColor: color.bgPrimary,
    borderTopLeftRadius: borderRadius.lg,
    borderTopRightRadius: borderRadius.lg,
  },
  title: {
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
    fontWeight: fontWeight.semibold,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    paddingRight: spacing.sm,
  },
  closeBtn: {
    flexShrink: 0,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '2rem',
    height: '2rem',
    borderRadius: borderRadius.md,
    color: {
      default: color.textFaint,
      ':hover': color.textSecondary,
    },
    backgroundColor: {
      default: 'transparent',
      ':hover': color.bgMuted,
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
    outlineOffset: 0,
  },
  iconLg: {
    width: '1.25rem',
    height: '1.25rem',
  },
  iconSm: {
    width: '1rem',
    height: '1rem',
  },
  iconSpacer: {
    marginRight: spacing.sm,
  },
  iconSpacerSm: {
    marginRight: '4px',
  },
  body: {
    padding: spacing.md,
  },
  muted: {
    color: color.textFaint,
  },
  danger: {
    color: color.textDanger,
  },
  description: {
    color: color.textMuted,
    marginBottom: spacing.md,
  },
  imageWrap: {
    marginBottom: spacing.md,
  },
  image: {
    width: '100%',
    borderRadius: borderRadius.md,
    boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
    objectFit: 'cover',
  },
  preformat: {
    whiteSpace: 'pre-line',
  },
  metaList: {
    marginTop: spacing.md,
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.sm,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textFaint,
  },
  metaRow: {
    display: 'flex',
    alignItems: 'center',
  },
  link: {
    color: {
      default: color.textAccent,
      ':hover': color.textAccentHover,
    },
    display: 'flex',
    alignItems: 'center',
    textDecoration: 'none',
  },
  footer: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopStyle: 'solid',
    borderTopColor: color.borderLight,
  },
  linkSmall: {
    color: {
      default: color.textAccent,
      ':hover': color.textAccentHover,
    },
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    display: 'inline-flex',
    alignItems: 'center',
    textDecoration: 'none',
  },
});
