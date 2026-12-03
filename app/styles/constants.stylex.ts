import * as stylex from '@stylexjs/stylex';

export const borderRadius = stylex.defineConsts({
  xs: '2px',
  sm: '4px',
  md: '6px',
  lg: '8px',
  full: '9999px',
});

export const spacing = stylex.defineConsts({
  xxs: '2px',
  xs: '4px',
  sm: '8px',
  md: '16px',
  lg: '24px',
  xl: '32px',
  xxl: '48px',
});

export const fontSize = stylex.defineConsts({
  xs: '12px',
  sm: '14px',
  base: '16px',
  lg: '18px',
  xl: '20px',
  '2xl': '24px',
  '3xl': '30px',
});

// Paired with `fontSize`: set both with the same key (e.g. fontSize.sm + lineHeight.sm),
// as Tailwind's text-* utilities did. Leaving it out inherits the 1.5 ratio from html.
export const lineHeight = stylex.defineConsts({
  xs: '16px',
  sm: '20px',
  base: '24px',
  lg: '28px',
  xl: '28px',
  '2xl': '32px',
  '3xl': '36px',
});

export const fontWeight = stylex.defineConsts({
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
});

export const breakpoints = stylex.defineConsts({
  sm: '@media (min-width: 640px)',
  md: '@media (min-width: 768px)',
  lg: '@media (min-width: 1024px)',
});
