import * as stylex from '@stylexjs/stylex';
import type { PractiseLength } from '~/types';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';

type PractiseSessionLengthSelectorProps = {
  selectedLength: PractiseLength;
  onLengthChange: (length: PractiseLength) => void;
};

export function PractiseSessionLengthSelector({
  selectedLength,
  onLengthChange,
}: PractiseSessionLengthSelectorProps) {
  const lengths: PractiseLength[] = [60, 90];

  return (
    <div {...stylex.props(styles.wrap)}>
      <h2 {...stylex.props(styles.heading)}>Practice Session Length</h2>
      <div {...stylex.props(styles.row)}>
        {lengths.map(length => (
          <label
            key={length}
            {...stylex.props(styles.option, selectedLength === length && styles.optionSelected)}
          >
            <input
              type="radio"
              name="practiseLength"
              value={length}
              checked={selectedLength === length}
              onChange={e => onLengthChange(Number(e.target.value) as PractiseLength)}
              {...stylex.props(styles.radio)}
            />
            <span {...stylex.props(styles.label)}>{length} minutes</span>
          </label>
        ))}
      </div>
    </div>
  );
}

const styles = stylex.create({
  wrap: {
    marginBottom: spacing.lg,
  },
  heading: {
    marginBottom: '12px',
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
    fontWeight: fontWeight.semibold,
  },
  row: {
    display: 'flex',
    gap: spacing.md,
  },
  option: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing.sm,
    cursor: 'pointer',
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderStyle: 'solid',
    borderColor: {
      default: color.borderDefault,
      ':hover': color.accentBorder,
    },
    paddingInline: spacing.md,
    paddingBlock: spacing.sm,
    transitionProperty: 'border-color, background-color',
    transitionDuration: '150ms',
  },
  optionSelected: {
    borderColor: color.accentBorder,
    backgroundColor: color.accentBg,
  },
  radio: {
    height: '1rem',
    width: '1rem',
  },
  label: {
    fontWeight: fontWeight.medium,
  },
});
