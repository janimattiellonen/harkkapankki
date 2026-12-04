import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { parseData } from '~/utils/validation';
import { seasonSchema } from '~/schemas/season';
import { addSessionsSchema } from '~/schemas/addSessions';

describe('parseData', () => {
  it('returns the parsed, transformed data on success', () => {
    const schema = z.object({ count: z.string().transform(val => Number(val)) });

    expect(parseData(schema, { count: '3' })).toEqual({ success: true, data: { count: 3 } });
  });

  it('maps each failing field to its message', () => {
    const result = parseData(seasonSchema, {
      name: '',
      startDate: 'nope',
      defaultDurationMin: '45',
    });

    expect(result).toEqual({
      success: false,
      errors: {
        name: 'Name is required',
        startDate: 'Invalid date',
        defaultDurationMin: 'Default duration must be 60 or 90',
      },
    });
  });

  it('keys an object-level refinement by its declared path', () => {
    const result = parseData(seasonSchema, {
      name: 'Summer',
      startDate: '2026-05-10',
      endDate: '2026-05-01',
    });

    expect(result).toEqual({
      success: false,
      errors: { endDate: 'End date must be on or after start date' },
    });
  });

  it('joins nested paths with dots', () => {
    const rows = JSON.stringify([{ date: '2026-05-01', startTime: '18:00', endTime: '18:15' }]);

    expect(parseData(addSessionsSchema, { rows })).toEqual({
      success: false,
      errors: { 'rows.0': 'End time must be at least 30 minutes after start time' },
    });
  });

  it('reports a custom issue raised in a transform', () => {
    expect(parseData(addSessionsSchema, { rows: '{oops' })).toEqual({
      success: false,
      errors: { rows: 'Invalid rows payload' },
    });
  });
});
