/**
 * Insert Content Script
 *
 * Inserts exercise content into the database from JSON files.
 *
 * Usage:
 *   npm run insert-exercises -- <path-to-json-file> [exercise-type]
 *   npx tsx scripts/insert-content.ts <path-to-json-file> [exercise-type]
 *
 * Parameters:
 *   - path-to-json-file: Path to JSON file containing exercise data
 *   - exercise-type: (Optional) Slug or ID of the exercise type to associate with all exercises.
 *                    If not provided, each exercise in the JSON must name its exercise type
 *                    with exerciseTypeSlug or exerciseTypeId.
 *
 * JSON Format (supports both single object and array):
 *   Single: { "header": "Title", "body": "Content...", "exerciseTypeSlug": "putting" }
 *   Array: [{ "header": "Title 1", "body": "Content...", "exerciseTypeId": "abc-123" }, ...]
 *
 * Examples:
 *   npm run insert-exercises -- ./docs/crawler/parsed-data/20240115/content.json
 *   npm run insert-exercises -- ./docs/crawler/parsed-data/20240115/content.json putting
 *   npm run insert-exercises -- ./docs/crawler/parsed-data/20240115/content.json abc-123-def
 */

import { PrismaClient } from '@prisma/client';
import { readFile } from 'fs/promises';
import { resolve } from 'path';
import { pathToFileURL } from 'url';

export type ExerciseData = {
  header: string;
  body: string;
  // An exercise names its exercise type with one of these. Both are looked
  // up as a slug or an ID, since the slug is the stable key (ADR-0011).
  exerciseTypeSlug?: string;
  exerciseTypeId?: string;
};

type ValidationResult = {
  isValid: boolean;
  missingProperties: string[];
};

export function validateExerciseData(data: unknown): ValidationResult {
  const missingProperties: string[] = [];

  if (!data || typeof data !== 'object') {
    return {
      isValid: false,
      missingProperties: ['data is not an object'],
    };
  }

  const exercise = data as Partial<ExerciseData>;

  if (!exercise.header || typeof exercise.header !== 'string') {
    missingProperties.push('header');
  }

  if (!exercise.body || typeof exercise.body !== 'string') {
    missingProperties.push('body');
  }

  const hasSlug = typeof exercise.exerciseTypeSlug === 'string' && exercise.exerciseTypeSlug !== '';
  const hasId = typeof exercise.exerciseTypeId === 'string' && exercise.exerciseTypeId !== '';

  if (!hasSlug && !hasId) {
    missingProperties.push('exerciseTypeSlug or exerciseTypeId');
  }

  if (hasSlug && hasId) {
    missingProperties.push('only one of exerciseTypeSlug and exerciseTypeId');
  }

  return {
    isValid: missingProperties.length === 0,
    missingProperties,
  };
}

/** The exercise type an exercise names: its slug, or else its ID. */
export function getExerciseTypeRef(exercise: ExerciseData): string {
  return exercise.exerciseTypeSlug || exercise.exerciseTypeId || '';
}

/** Finds an exercise type by its slug or by its ID. */
export function findExerciseType(db: PrismaClient, ref: string) {
  return db.exerciseType.findFirst({
    where: { OR: [{ slug: ref }, { id: ref }] },
    select: { id: true, slug: true },
  });
}

// Slugify function (same as in app/utils/slugify.ts)
function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/ä/g, 'a')
    .replace(/ö/g, 'o')
    .replace(/å/g, 'a')
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9\-_]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function insertExercises({
  db,
  jsonFilePath,
  exerciseTypeRef,
}: {
  db: PrismaClient;
  jsonFilePath: string;
  // A slug or an ID from the command line; it overrides the JSON's own
  exerciseTypeRef?: string;
}) {
  try {
    console.log(`Reading JSON file: ${jsonFilePath}\n`);

    const absolutePath = resolve(jsonFilePath);
    const fileContent = await readFile(absolutePath, 'utf-8');
    const rawData = JSON.parse(fileContent);

    // Support both single object and array
    const dataArray = Array.isArray(rawData) ? rawData : [rawData];

    console.log(`Found ${dataArray.length} exercise(s) to insert\n`);

    // Apply the command-line exercise type if provided, otherwise use the JSON's
    const exercises = dataArray.map(data =>
      exerciseTypeRef
        ? { ...data, exerciseTypeSlug: exerciseTypeRef, exerciseTypeId: undefined }
        : data
    ) as ExerciseData[];

    // Validate all exercises
    for (const [index, exercise] of exercises.entries()) {
      const validation = validateExerciseData(exercise);

      if (!validation.isValid) {
        console.error(`❌ Invalid data structure for exercise ${index + 1}.`);
        console.error(`Missing or invalid properties: ${validation.missingProperties.join(', ')}`);
        process.exit(1);
      }
    }

    // Verify that all exercise types exist
    const uniqueExerciseTypeRefs = [...new Set(exercises.map(getExerciseTypeRef))];
    console.log(`Verifying ${uniqueExerciseTypeRefs.length} exercise type(s)...`);

    const exerciseTypeIdByRef = new Map<string, string>();

    for (const ref of uniqueExerciseTypeRefs) {
      const exerciseType = await findExerciseType(db, ref);

      if (!exerciseType) {
        console.error(`❌ No exercise type has the slug or ID "${ref}".`);
        process.exit(1);
      }

      exerciseTypeIdByRef.set(ref, exerciseType.id);
      console.log(`  ✓ Exercise type found: ${exerciseType.slug}`);
    }

    console.log();

    // Get all existing slugs for uniqueness checking
    const allExistingSlugs = await db.exercise.findMany({
      select: { slug: true },
    });

    const existingSlugSet = new Set(allExistingSlugs.map(e => e.slug));

    // Process each exercise
    const createdExercises = [];

    for (const [index, exerciseData] of exercises.entries()) {
      console.log(
        `\n[${index + 1}/${exercises.length}] Creating exercise: "${exerciseData.header}"...`
      );

      // Generate unique slug
      const baseSlug = slugify(exerciseData.header);
      let finalSlug = baseSlug;
      let counter = 1;

      while (existingSlugSet.has(finalSlug)) {
        counter++;
        finalSlug = `${baseSlug}-${counter}`;
      }

      existingSlugSet.add(finalSlug); // Add to set for next iterations

      const exerciseTypeId = exerciseTypeIdByRef.get(getExerciseTypeRef(exerciseData))!;

      console.log(`  Slug: ${finalSlug}`);
      console.log(`  Exercise Type: ${exerciseTypeId}`);
      console.log(`  Content length: ${exerciseData.body.length} characters`);

      // Create the exercise
      const exercise = await db.exercise.create({
        data: {
          slug: finalSlug,
          name: exerciseData.header,
          content: exerciseData.body,
          description: null,
          image: null,
          youtubeVideo: null,
          duration: 0,
          exerciseType: {
            connect: { id: exerciseTypeId },
          },
        },
      });

      console.log(`  ✅ Created! ID: ${exercise.id}`);
      createdExercises.push(exercise);
    }

    console.log(`\n${'='.repeat(60)}`);
    console.log(`✅ Successfully created ${createdExercises.length} exercise(s)!`);
    console.log(`${'='.repeat(60)}`);
    createdExercises.forEach((ex, i) => {
      console.log(`\n${i + 1}. ${ex.name}`);
      console.log(`   ID: ${ex.id}`);
      console.log(`   Slug: ${ex.slug}`);
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('ENOENT')) {
        console.error(`❌ File not found: ${jsonFilePath}`);
      } else if (error.message.includes('JSON')) {
        console.error(`❌ Invalid JSON in file: ${jsonFilePath}`);
        console.error(`   ${error.message}`);
      } else {
        console.error('❌ Error inserting exercise:', error.message);
      }
    } else {
      console.error('❌ Unknown error:', error);
    }
    process.exit(1);
  } finally {
    await db.$disconnect();
  }
}

// Runs only when the script is started directly, so tests can import it.
const isMainModule =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  // Get the file path and optional exercise type from command line arguments
  const args = process.argv.slice(2);

  if (args.length < 1) {
    console.error('❌ Usage: npm run insert-exercises -- <path-to-json-file> [exercise-type]');
    console.error('\nExamples:');
    console.error(
      '  npm run insert-exercises -- docs/junnufriba-crawler/parsed-data/2025-10-07_09-10-16-199Z/content.json'
    );
    console.error(
      '  npm run insert-exercises -- docs/junnufriba-crawler/parsed-data/2025-10-07_09-10-16-199Z/content.json putting'
    );
    console.error(
      '\nNote: The JSON file can contain either a single exercise object or an array of exercise objects.'
    );
    console.error(
      '      The exercise type is a slug or an ID. If it is not given as a parameter, each exercise'
    );
    console.error('      must name it in the JSON with exerciseTypeSlug or exerciseTypeId.');
    process.exit(1);
  }

  insertExercises({
    db: new PrismaClient(),
    jsonFilePath: args[0],
    exerciseTypeRef: args[1], // Optional
  });
}
