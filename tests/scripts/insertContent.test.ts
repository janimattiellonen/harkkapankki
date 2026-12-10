import { mkdtemp, rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import path from 'path';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { assertTestDatabase, db } from '../setup/db-setup';
import { setupBasicExerciseTypes } from '../setup/test-helpers';
import {
  findExerciseType,
  insertExercises,
  validateExerciseData,
} from '../../scripts/insert-content';

describe('scripts/insert-content.ts', () => {
  let putting: { id: string };
  let backhand: { id: string };
  let dir: string;

  beforeEach(async () => {
    await assertTestDatabase(db);
    await db.$executeRaw`TRUNCATE TABLE exercise_types RESTART IDENTITY CASCADE`;
    ({ putting, backhand } = await setupBasicExerciseTypes());
    dir = await mkdtemp(path.join(tmpdir(), 'insert-content-'));
    // The script reports every step on the console.
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(dir, { recursive: true, force: true });
  });

  async function writeJson(content: unknown) {
    const file = path.join(dir, 'content.json');
    await writeFile(file, JSON.stringify(content));
    return file;
  }

  async function categoryOf(name: string) {
    return (await db.exercise.findFirstOrThrow({ where: { name } })).exerciseTypeId;
  }

  describe('findExerciseType', () => {
    it('finds an exercise type by its slug or by its ID', async () => {
      expect(await findExerciseType(db, 'putting')).toEqual({ id: putting.id, slug: 'putting' });
      expect(await findExerciseType(db, putting.id)).toEqual({ id: putting.id, slug: 'putting' });
      expect(await findExerciseType(db, 'no-such-type')).toBeNull();
    });
  });

  describe('validateExerciseData', () => {
    it('accepts an exercise that names its type by slug or by ID, but not both', () => {
      expect(validateExerciseData({ header: 'A', body: 'B', exerciseTypeSlug: 'putting' })).toEqual(
        { isValid: true, missingProperties: [] }
      );
      expect(validateExerciseData({ header: 'A', body: 'B', exerciseTypeId: 'abc' }).isValid).toBe(
        true
      );
      expect(validateExerciseData({ header: 'A', body: 'B' }).missingProperties).toEqual([
        'exerciseTypeSlug or exerciseTypeId',
      ]);
      expect(
        validateExerciseData({
          header: 'A',
          body: 'B',
          exerciseTypeSlug: 'putting',
          exerciseTypeId: 'abc',
        }).isValid
      ).toBe(true);
    });
  });

  describe('insertExercises', () => {
    it('takes the exercise type from the JSON, by slug or by ID', async () => {
      const jsonFilePath = await writeJson([
        { header: 'Slug drill', body: 'Text', exerciseTypeSlug: 'putting' },
        { header: 'Id drill', body: 'Text', exerciseTypeId: backhand.id },
      ]);

      await insertExercises({ db, jsonFilePath });

      expect(await categoryOf('Slug drill')).toBe(putting.id);
      expect(await categoryOf('Id drill')).toBe(backhand.id);
    });

    it('leaves the duration unset', async () => {
      const jsonFilePath = await writeJson([
        { header: 'Imported drill', body: 'Text', exerciseTypeSlug: 'putting' },
      ]);

      await insertExercises({ db, jsonFilePath });

      const exercise = await db.exercise.findFirstOrThrow({ where: { name: 'Imported drill' } });
      expect(exercise.duration).toBeNull();
    });

    it('takes the exercise type from the command line, by slug or by ID, over the JSON', async () => {
      const jsonFilePath = await writeJson({
        header: 'Override drill',
        body: 'Text',
        exerciseTypeSlug: 'putting',
      });

      await insertExercises({ db, jsonFilePath, exerciseTypeRef: 'backhand' });
      await insertExercises({ db, jsonFilePath, exerciseTypeRef: putting.id });

      const exercises = await db.exercise.findMany({
        where: { name: 'Override drill' },
        orderBy: { slug: 'asc' },
      });
      expect(exercises.map(({ slug, exerciseTypeId }) => [slug, exerciseTypeId])).toEqual([
        ['override-drill', backhand.id],
        ['override-drill-2', putting.id],
      ]);
    });
  });
});
