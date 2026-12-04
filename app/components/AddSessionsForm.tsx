import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { Form, Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '~/components/Button';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';

const MIN_SESSIONS = 1;
const MAX_SESSIONS = 20;
const DEFAULT_TIME_FALLBACK = '17:00';
const DEFAULT_DURATION_FALLBACK = 90;
const DEFAULT_DAY_OF_WEEK_FALLBACK = 3;

export type SessionRow = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
};

type SeasonDefaults = {
  startDate: Date | string | null;
  endDate: Date | string | null;
  defaultDayOfWeek: number | null;
  defaultStartTime: string | null;
  defaultDurationMin: number | null;
};

type AddSessionsFormProps = {
  season: SeasonDefaults;
  cancelHref: string;
  submitText: string;
  initialCount?: number;
  errors?: Record<string, string>;
};

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function formatDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function addMinutes(timeStr: string, minutes: number): string {
  const [h, m] = timeStr.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const newH = Math.floor((total / 60) % 24);
  const newM = total % 60;
  return `${pad(newH)}:${pad(newM)}`;
}

function diffMinutes(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  return eh * 60 + em - (sh * 60 + sm);
}

function nextOccurrenceOfWeekday(fromDate: Date, isoDayOfWeek: number): Date {
  const jsTarget = isoDayOfWeek === 7 ? 0 : isoDayOfWeek;
  const result = new Date(fromDate);
  const diff = (jsTarget - result.getDay() + 7) % 7;
  result.setDate(result.getDate() + diff);
  return result;
}

function buildInitialRows(count: number, season: SeasonDefaults): SessionRow[] {
  const startTime = season.defaultStartTime || DEFAULT_TIME_FALLBACK;
  const duration = season.defaultDurationMin || DEFAULT_DURATION_FALLBACK;
  const dayOfWeek = season.defaultDayOfWeek || DEFAULT_DAY_OF_WEEK_FALLBACK;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const seasonStart = season.startDate ? new Date(season.startDate) : null;
  const fromDate = seasonStart && seasonStart > today ? seasonStart : today;
  let cursor = nextOccurrenceOfWeekday(fromDate, dayOfWeek);

  const rows: SessionRow[] = [];
  for (let i = 0; i < count; i++) {
    rows.push({
      id: crypto.randomUUID(),
      date: formatDate(cursor),
      startTime,
      endTime: addMinutes(startTime, duration),
    });
    cursor = new Date(cursor);
    cursor.setDate(cursor.getDate() + 7);
  }
  return rows;
}

export default function AddSessionsForm({
  season,
  cancelHref,
  submitText,
  initialCount = 3,
  errors,
}: AddSessionsFormProps) {
  const { t } = useTranslation();
  const initialRows = buildInitialRows(initialCount, season);
  const [count, setCount] = useState(initialCount);
  const [rows, setRows] = useState<SessionRow[]>(initialRows);
  const [clientError, setClientError] = useState<string | null>(null);

  const handleCountChange = (raw: string) => {
    const next = Number(raw);
    if (!Number.isFinite(next) || next < MIN_SESSIONS || next > MAX_SESSIONS) {
      return;
    }
    setCount(next);
    if (next > rows.length) {
      const additional = next - rows.length;
      const lastRow = rows[rows.length - 1];
      const baseDate = lastRow ? new Date(lastRow.date) : new Date();
      const startTime = lastRow?.startTime || season.defaultStartTime || DEFAULT_TIME_FALLBACK;
      const duration = lastRow
        ? diffMinutes(lastRow.startTime, lastRow.endTime)
        : season.defaultDurationMin || DEFAULT_DURATION_FALLBACK;
      const newRows: SessionRow[] = [];
      for (let i = 1; i <= additional; i++) {
        const d = new Date(baseDate);
        d.setDate(d.getDate() + 7 * i);
        newRows.push({
          id: crypto.randomUUID(),
          date: formatDate(d),
          startTime,
          endTime: addMinutes(startTime, duration > 0 ? duration : DEFAULT_DURATION_FALLBACK),
        });
      }
      setRows([...rows, ...newRows]);
    } else if (next < rows.length) {
      setRows(rows.slice(0, next));
    }
  };

  const handleRegenerate = () => {
    setRows(buildInitialRows(count, season));
  };

  const updateRow = (id: string, updates: Partial<SessionRow>) => {
    setRows(prev => prev.map(r => (r.id === id ? { ...r, ...updates } : r)));
  };

  const handleStartTimeChange = (id: string, newStart: string) => {
    setRows(prev =>
      prev.map(r => {
        if (r.id !== id) {
          return r;
        }
        const duration = diffMinutes(r.startTime, r.endTime);
        return {
          ...r,
          startTime: newStart,
          endTime: addMinutes(
            newStart,
            duration > 0 ? duration : season.defaultDurationMin || DEFAULT_DURATION_FALLBACK
          ),
        };
      })
    );
  };

  const removeRow = (id: string) => {
    setRows(prev => {
      const next = prev.filter(r => r.id !== id);
      setCount(next.length);
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    if (rows.length === 0) {
      e.preventDefault();
      setClientError(t('addSessions.atLeastOne'));
      return;
    }
    for (const row of rows) {
      if (!row.date || !row.startTime || !row.endTime) {
        e.preventDefault();
        setClientError(t('addSessions.allFieldsRequired'));
        return;
      }
      if (diffMinutes(row.startTime, row.endTime) <= 0) {
        e.preventDefault();
        setClientError(t('addSessions.endAfterStart'));
        return;
      }
    }
    setClientError(null);
  };

  return (
    <Form method="post" onSubmit={handleSubmit} noValidate>
      <fieldset {...stylex.props(styles.fieldset)}>
        <legend {...stylex.props(styles.legend)}>{t('addSessions.section')}</legend>

        <div {...stylex.props(styles.controlsRow)}>
          <div>
            <label htmlFor="sessionCount" {...stylex.props(styles.fieldLabel)}>
              {t('addSessions.howMany')}
            </label>
            <input
              type="number"
              id="sessionCount"
              min={MIN_SESSIONS}
              max={MAX_SESSIONS}
              value={count}
              onChange={e => handleCountChange(e.target.value)}
              {...stylex.props(styles.countInput)}
            />
          </div>
          <button type="button" onClick={handleRegenerate} {...stylex.props(styles.regenerateBtn)}>
            {t('addSessions.regenerate')}
          </button>
        </div>

        {rows.length > 0 ? (
          <div {...stylex.props(styles.scrollX)}>
            <table {...stylex.props(styles.table)}>
              <thead>
                <tr {...stylex.props(styles.headRow)}>
                  <th {...stylex.props(styles.th)}>#</th>
                  <th {...stylex.props(styles.th)}>{t('addSessions.date')}</th>
                  <th {...stylex.props(styles.th)}>{t('addSessions.startTime')}</th>
                  <th {...stylex.props(styles.th)}>{t('addSessions.endTime')}</th>
                  <th {...stylex.props(styles.thLast)}></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={row.id} {...stylex.props(styles.bodyRow)}>
                    <td {...stylex.props(styles.tdIndex)}>{idx + 1}</td>
                    <td {...stylex.props(styles.td)}>
                      <input
                        type="date"
                        value={row.date}
                        onChange={e => updateRow(row.id, { date: e.target.value })}
                        {...stylex.props(styles.cellInput)}
                        aria-label={t('addSessions.rowDate', { index: idx + 1 })}
                      />
                    </td>
                    <td {...stylex.props(styles.td)}>
                      <input
                        type="time"
                        value={row.startTime}
                        onChange={e => handleStartTimeChange(row.id, e.target.value)}
                        {...stylex.props(styles.cellInput)}
                        aria-label={t('addSessions.rowStartTime', { index: idx + 1 })}
                      />
                    </td>
                    <td {...stylex.props(styles.td)}>
                      <input
                        type="time"
                        value={row.endTime}
                        onChange={e => updateRow(row.id, { endTime: e.target.value })}
                        {...stylex.props(styles.cellInput)}
                        aria-label={t('addSessions.rowEndTime', { index: idx + 1 })}
                      />
                    </td>
                    <td {...stylex.props(styles.tdLast)}>
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        {...stylex.props(styles.removeBtn)}
                        aria-label={t('addSessions.removeRow', { index: idx + 1 })}
                      >
                        {t('addSessions.remove')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p {...stylex.props(styles.emptyText)}>{t('addSessions.empty')}</p>
        )}

        {clientError && <p {...stylex.props(styles.errorText)}>{clientError}</p>}
        {errors?.rows && <p {...stylex.props(styles.errorText)}>{errors.rows}</p>}
      </fieldset>

      <input type="hidden" name="rows" value={JSON.stringify(rows)} />

      <div {...stylex.props(styles.actions)}>
        <Link to={cancelHref} {...stylex.props(styles.cancel)}>
          {t('common.cancel')}
        </Link>
        <Button type="submit">{submitText}</Button>
      </div>
    </Form>
  );
}

const styles = stylex.create({
  fieldset: {
    marginBottom: spacing.lg,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderLight,
    padding: spacing.md,
    minWidth: 0,
  },
  legend: {
    paddingInline: spacing.sm,
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
    fontWeight: fontWeight.semibold,
  },
  controlsRow: {
    marginBottom: spacing.md,
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    gap: spacing.md,
  },
  fieldLabel: {
    marginBottom: '4px',
    display: 'block',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
  },
  countInput: {
    width: '6rem',
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderDefault,
    paddingInline: '12px',
    paddingBlock: spacing.sm,
  },
  regenerateBtn: {
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderDefault,
    paddingInline: '12px',
    paddingBlock: spacing.sm,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    backgroundColor: {
      default: 'transparent',
      ':hover': color.bgSecondary,
    },
    cursor: 'pointer',
  },
  scrollX: {
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    borderCollapse: 'collapse',
  },
  headRow: {
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
    borderBottomColor: color.borderLight,
    textAlign: 'left',
    fontWeight: fontWeight.medium,
    color: color.textSecondary,
  },
  th: {
    paddingBlock: spacing.sm,
    paddingRight: spacing.md,
  },
  thLast: {
    paddingBlock: spacing.sm,
  },
  bodyRow: {
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
    borderBottomColor: color.borderLight,
  },
  td: {
    paddingBlock: spacing.sm,
    paddingRight: spacing.md,
  },
  tdLast: {
    paddingBlock: spacing.sm,
  },
  tdIndex: {
    paddingBlock: spacing.sm,
    paddingRight: spacing.md,
    color: color.textFaint,
  },
  cellInput: {
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderDefault,
    paddingInline: spacing.sm,
    paddingBlock: '4px',
  },
  removeBtn: {
    paddingInline: spacing.sm,
    paddingBlock: '4px',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: {
      default: color.textDanger,
      ':hover': color.textDangerHover,
    },
    backgroundColor: 'transparent',
    borderWidth: 0,
    borderStyle: 'none',
    cursor: 'pointer',
  },
  emptyText: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textMuted,
  },
  errorText: {
    marginTop: spacing.sm,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textDanger,
  },
  actions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
  },
  cancel: {
    display: 'inline-flex',
    alignItems: 'center',
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderDefault,
    paddingInline: spacing.md,
    paddingBlock: spacing.sm,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    backgroundColor: {
      default: 'transparent',
      ':hover': color.bgSecondary,
    },
    textDecoration: 'none',
  },
});
