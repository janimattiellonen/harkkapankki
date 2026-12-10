import { describe, it, expect } from 'vitest';
import { exerciseSchema, exerciseFormSchema } from '~/schemas/exercise';

const validInput = {
  name: 'Circle Putting Drill',
  content: 'Make each putt',
  exerciseTypeId: '0b8d5b9e-6f3e-4f6b-9c1a-2d4e8f7a1b3c',
};

describe('exerciseSchema duration (server-side, transforming)', () => {
  it('turns an empty duration into null', () => {
    const result = exerciseSchema.safeParse({ ...validInput, duration: '' });

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.duration).toBeNull();
  });

  it('turns a duration into a number', () => {
    const result = exerciseSchema.safeParse({ ...validInput, duration: '15' });

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.duration).toBe(15);
  });

  it.each(['1', '255'])('accepts the bound %s', duration => {
    expect(exerciseSchema.safeParse({ ...validInput, duration }).success).toBe(true);
  });

  it.each(['0', '256', '-5', 'abc'])('rejects %s', duration => {
    const result = exerciseSchema.safeParse({ ...validInput, duration });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues[0].path).toEqual(['duration']);
  });
});

describe('exerciseFormSchema duration (client-side)', () => {
  it('accepts an empty duration and keeps it as a string', () => {
    const result = exerciseFormSchema.safeParse({ ...validInput, duration: '' });

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.duration).toBe('');
  });

  it('rejects 0', () => {
    expect(exerciseFormSchema.safeParse({ ...validInput, duration: '0' }).success).toBe(false);
  });
});
