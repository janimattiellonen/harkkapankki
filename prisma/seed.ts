import { PrismaClient } from '@prisma/client';
import { seedStarterSet } from './starterSet';

// Run by `npx prisma db seed`, and by Prisma after `prisma migrate reset`.
// It fills an empty database with the starter set and leaves any other
// database alone (ADR-0010).
const db = new PrismaClient();

try {
  const result = await seedStarterSet(db);

  if (result.seeded) {
    console.log('Seeded the starter categories, sections, section durations and section links. 🌱');
  } else {
    console.log(
      `Skipped seeding: the database already has ${result.exerciseTypeCount} categories and ` +
        `${result.sectionCount} sections, so nothing was written. The seed only fills an empty ` +
        'database. To get real data, restore a backup (see "Database backups" in README.md).'
    );
  }
} catch (error) {
  console.error('Seeding failed. Nothing was written.', error);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
