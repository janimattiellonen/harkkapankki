import * as stylex from '@stylexjs/stylex';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { color } from '~/styles/tokens.stylex';
import {
  borderRadius,
  breakpoints,
  fontSize,
  fontWeight,
  lineHeight,
  spacing,
} from '~/styles/constants.stylex';

export default function Layout({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();

  return (
    <div {...stylex.props(styles.shell)}>
      <nav {...stylex.props(styles.nav)}>
        <div {...stylex.props(styles.navContainer)}>
          <div {...stylex.props(styles.navInner)}>
            <div {...stylex.props(styles.navBrandWrap)}>
              <Link to="/" {...stylex.props(styles.brandLink)}>
                <span {...stylex.props(styles.brandText)}>Harkkapankki</span>
              </Link>
              <div {...stylex.props(styles.navLinks)}>
                <Link to="/seasons" {...stylex.props(styles.navLink)}>
                  {t('navigation.seasons', 'Kaudet')}
                </Link>
                <Link to="/practise-sessions" {...stylex.props(styles.navLink)}>
                  {t('navigation.sessions', 'Harjoituskerrat')}
                </Link>
                <Link to="/exercises" {...stylex.props(styles.navLink)}>
                  {t('navigation.exercises', 'Harjoitukset')}
                </Link>
                <Link to="/exercise-types" {...stylex.props(styles.navLink)}>
                  {t('navigation.exerciseTypes', 'Harjoitustyypit')}
                </Link>
                <Link to="/sections" {...stylex.props(styles.navLink)}>
                  {t('navigation.sections', 'Osiot')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </nav>
      <main {...stylex.props(styles.main)}>{children}</main>
    </div>
  );
}

const styles = stylex.create({
  shell: {
    minHeight: '100vh',
    backgroundColor: color.bgSecondary,
  },
  nav: {
    backgroundColor: color.bgPrimary,
    boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  },
  navContainer: {
    maxWidth: '80rem',
    marginInline: 'auto',
    // Inline queries: StyleX orders overlapping media queries only when they are
    // literal strings, not `breakpoints` consts (ADR-0009).
    paddingInline: {
      default: spacing.md,
      '@media (min-width: 640px)': spacing.lg,
      '@media (min-width: 1024px)': spacing.xl,
    },
  },
  navInner: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
    paddingBlock: {
      default: '12px',
      [breakpoints.sm]: 0,
    },
    height: {
      default: 'auto',
      [breakpoints.sm]: '4rem',
    },
  },
  navBrandWrap: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  brandLink: {
    display: 'flex',
    alignItems: 'center',
    color: 'inherit',
    textDecoration: 'none',
  },
  brandText: {
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
    fontWeight: fontWeight.bold,
  },
  navLinks: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginLeft: {
      default: spacing.sm,
      [breakpoints.sm]: spacing.lg,
    },
    columnGap: {
      default: spacing.xs,
      [breakpoints.sm]: spacing.md,
    },
  },
  navLink: {
    color: {
      default: color.textSecondary,
      ':hover': color.textPrimary,
    },
    textDecoration: 'none',
    paddingInline: {
      default: spacing.sm,
      [breakpoints.sm]: '12px',
    },
    paddingBlock: spacing.sm,
    borderRadius: borderRadius.md,
    fontSize: {
      default: fontSize.sm,
      [breakpoints.sm]: fontSize.base,
    },
    lineHeight: {
      default: lineHeight.sm,
      [breakpoints.sm]: lineHeight.base,
    },
  },
  main: {
    maxWidth: '80rem',
    marginInline: 'auto',
    paddingBlock: spacing.lg,
    // Inline queries, see navContainer.
    paddingInline: {
      default: 0,
      '@media (min-width: 640px)': spacing.lg,
      '@media (min-width: 1024px)': spacing.xl,
    },
  },
});
