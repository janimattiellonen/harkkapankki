import * as stylex from '@stylexjs/stylex';
import { Link } from 'react-router';
import { useEffect, useState } from 'react';
import type MDEditor from '@uiw/react-md-editor';
import { rehypeYouTube } from '~/utils/rehype-youtube';
import { useTranslation } from 'react-i18next';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import { focusRing } from '~/styles/focusRing';

type Exercise = {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  content: string;
  image?: string | null;
  youtubeVideo?: string | null;
  duration: number | null;
  exerciseTypePath?: string | null;
  createdAt: Date;
};

type ExerciseDetailPageProps = {
  exercise: Exercise;
};

export default function ExerciseDetailPage({ exercise }: ExerciseDetailPageProps) {
  const [MarkdownComponent, setMarkdownComponent] = useState<typeof MDEditor.Markdown | null>(null);
  const { t } = useTranslation();

  useEffect(() => {
    import('@uiw/react-md-editor').then(mod => {
      setMarkdownComponent(() => mod.default.Markdown);
    });
  }, []);

  const formatDate = (dateString: Date | string, locale: string = 'fi-FI') => {
    return new Date(dateString).toLocaleDateString(locale);
  };

  return (
    <div {...stylex.props(styles.page)}>
      <div {...stylex.props(styles.header)}>
        <div>
          <h1 {...stylex.props(styles.title)}>{exercise.name}</h1>
          <p {...stylex.props(styles.dateText)}>{formatDate(exercise.createdAt)}</p>
        </div>
        <Link
          to={`/exercises/${exercise.id}/edit`}
          {...stylex.props(styles.editLink, focusRing.ringOffset)}
        >
          {t('exercises.edit')}
        </Link>
      </div>

      {exercise.description && <p {...stylex.props(styles.description)}>{exercise.description}</p>}

      {exercise.image && (
        <div {...stylex.props(styles.imageWrap)}>
          <img src={exercise.image} alt={exercise.name} {...stylex.props(styles.image)} />
        </div>
      )}

      <div {...stylex.props(styles.contentCard)}>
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
        </div>

        {exercise.youtubeVideo && (
          <div {...stylex.props(styles.videoBlock)}>
            <h2 {...stylex.props(styles.videoHeading)}>{t('exercises.videoTutorial')}</h2>
            <a
              href={exercise.youtubeVideo}
              target="_blank"
              rel="noopener noreferrer"
              {...stylex.props(styles.videoLink)}
            >
              <svg
                {...stylex.props(styles.iconXl, styles.iconSpacer)}
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
              {t('exercises.watchTutorial')}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = stylex.create({
  page: {
    padding: spacing.lg,
    maxWidth: '56rem',
    marginInline: 'auto',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize['3xl'],
    lineHeight: lineHeight['3xl'],
    fontWeight: fontWeight.bold,
  },
  dateText: {
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    color: color.textFaint,
    marginTop: '4px',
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
  description: {
    color: color.textMuted,
    marginBottom: spacing.lg,
  },
  imageWrap: {
    marginBottom: spacing.lg,
  },
  image: {
    width: '100%',
    maxWidth: '42rem',
    borderRadius: borderRadius.lg,
    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
    objectFit: 'cover',
  },
  contentCard: {
    backgroundColor: color.bgPrimary,
    boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
  },
  preformat: {
    whiteSpace: 'pre-line',
  },
  metaList: {
    marginTop: spacing.lg,
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.sm,
  },
  metaRow: {
    display: 'flex',
    alignItems: 'center',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textFaint,
  },
  iconLg: {
    width: '1.25rem',
    height: '1.25rem',
  },
  iconXl: {
    width: '1.5rem',
    height: '1.5rem',
  },
  iconSpacer: {
    marginRight: spacing.sm,
  },
  videoBlock: {
    marginTop: spacing.lg,
  },
  videoHeading: {
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.md,
  },
  videoLink: {
    color: {
      default: color.textAccent,
      ':hover': color.textAccentHover,
    },
    display: 'flex',
    alignItems: 'center',
    textDecoration: 'none',
  },
});
