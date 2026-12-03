import * as stylex from '@stylexjs/stylex';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  borderRadius,
  breakpoints,
  fontSize,
  fontWeight,
  lineHeight,
  spacing,
} from '~/styles/constants.stylex';
import { color } from '~/styles/tokens.stylex';

type FeatureBoxProps = {
  imagePath: string;
  title: string;
  href: string;
};

function FeatureBox({ imagePath, title, href }: FeatureBoxProps) {
  return (
    <Link to={href} {...stylex.props(styles.featureLink)}>
      <img src={imagePath} alt={title} {...stylex.props(styles.featureImage)} />
      <div {...stylex.props(styles.featureOverlay)}>
        <div {...stylex.props(styles.featureLabel)}>
          <h2 {...stylex.props(styles.featureTitle)}>{title}</h2>
        </div>
      </div>
    </Link>
  );
}

export default function HomePage() {
  const { t } = useTranslation();

  return (
    <div {...stylex.props(styles.container)}>
      <div {...stylex.props(styles.grid)}>
        <FeatureBox
          imagePath="/app/asssets/images/exercise-plan.png"
          title={t('home.designSession')}
          href="/practise-sessions/new"
        />
        <FeatureBox
          imagePath="/app/asssets/images/piggybank.png"
          title={t('home.exerciseBank')}
          href="/exercises"
        />
        <FeatureBox
          imagePath={'/app/asssets/images/exercise.png'}
          title={t('home.createExercise')}
          href={'/exercises/new'}
        />
        <FeatureBox
          imagePath="/app/asssets/images/exercise-plan.png"
          title={t('home.seasons')}
          href="/seasons"
        />
      </div>
    </div>
  );
}

const styles = stylex.create({
  container: {
    marginInline: 'auto',
    paddingInline: spacing.md,
    paddingBlock: '2rem',
    width: '100%',
    // Same steps as Tailwind's `container`. Inline queries: StyleX orders overlapping
    // media queries only when they are literal strings (ADR-0009).
    maxWidth: {
      default: 'none',
      '@media (min-width: 640px)': '640px',
      '@media (min-width: 768px)': '768px',
      '@media (min-width: 1024px)': '1024px',
      '@media (min-width: 1280px)': '1280px',
      '@media (min-width: 1536px)': '1536px',
    },
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'repeat(1, minmax(0, 1fr))',
      [breakpoints.md]: 'repeat(2, minmax(0, 1fr))',
    },
    gap: spacing.lg,
  },
  featureLink: {
    position: 'relative',
    display: 'block',
    overflow: 'hidden',
    borderRadius: borderRadius.lg,
    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
    transitionProperty: 'transform',
    transitionDuration: '150ms',
    transform: {
      default: 'scale(1)',
      ':hover': 'scale(1.05)',
    },
    minHeight: '300px',
  },
  featureImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    height: '100%',
    width: '100%',
    objectFit: 'cover',
  },
  featureOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureLabel: {
    borderRadius: borderRadius.md,
    backgroundColor: 'rgba(31, 41, 55, 0.6)',
    paddingInline: spacing.lg,
    paddingBlock: '12px',
    backdropFilter: 'blur(4px)',
  },
  featureTitle: {
    textAlign: 'center',
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight['2xl'],
    fontWeight: fontWeight.bold,
    color: color.textOnColor,
  },
});
