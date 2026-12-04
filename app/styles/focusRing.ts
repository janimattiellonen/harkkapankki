import * as stylex from '@stylexjs/stylex';
import { color } from './tokens.stylex';

// Keyboard focus indicator for links and inputs, replacing Tailwind's
// `focus:ring-2 focus:ring-blue-500` (`ringOffset`: plus `focus:ring-offset-2`).
// Uses an outline on :focus-visible like Button.tsx, so it also shows in forced-colors mode.
export const focusRing = stylex.create({
  ring: {
    outlineStyle: {
      default: null,
      ':focus-visible': 'solid',
    },
    outlineWidth: {
      default: null,
      ':focus-visible': '2px',
    },
    outlineColor: {
      default: null,
      ':focus-visible': color.accentBorder,
    },
    outlineOffset: {
      default: null,
      ':focus-visible': 0,
    },
  },
  ringOffset: {
    outlineStyle: {
      default: null,
      ':focus-visible': 'solid',
    },
    outlineWidth: {
      default: null,
      ':focus-visible': '2px',
    },
    outlineColor: {
      default: null,
      ':focus-visible': color.accentBorder,
    },
    outlineOffset: {
      default: null,
      ':focus-visible': '2px',
    },
  },
});
