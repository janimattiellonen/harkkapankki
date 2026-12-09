# 0010. The seeder becomes a guarded starter set, with a backup script

- **Status:** Proposed
- **Date:** 2026-12-04
- **Deciders:** janimattiellonen
- **Related:** issue #66, ADR-0011 (category and section model, issue #67; planned, lands with that PR), ADR-0003, ADR-0002

## Context

`prisma/seed.ts` was written when everything in the database came from it.
It starts by deleting every exercise, section link, section and category
(`prisma/seed.ts:115-124`), one `deleteMany` at a time and outside a
transaction. It then recreates the categories, category groups, sections and
section links. Deleting the exercises sets the session items' exercise to
null. Deleting the sections and categories then cascades to the session items
themselves.

The database no longer matches that assumption. As of 2026-12-04:

- The 20 exercises were imported from the crawler JSON (ADR-0002) and then
  configured by hand in the app. The JSON can't restore those edits.
- 12 of the exercises embed images from `public/uploads/` in their text.
  Those files are on disk and gitignored, not in the database, so a database
  dump alone doesn't hold complete exercises.
- There are 42 sessions with 213 session items across 3 seasons.
- ADR-0011 makes categories and section contents app-managed, so the
  seeder's copy of that data goes stale as soon as someone edits it in the
  app.

The seeder runs from `npx prisma db seed`. Prisma also runs it automatically
after `prisma migrate reset`, and after a reset that `prisma migrate dev`
offers. Run on the current database, it would delete every exercise and
session item.

No change to the seeder protects against `prisma migrate reset` itself,
because it drops the whole database before seeding. Only a backup does, and
there was no documented backup routine.

No code refers to any category or section slug, so the starter data is only
content for a new, empty database. New empty databases are rare: a new
development setup is one. At the junnufriba.fi handover, the current database
will most likely be moved, not started fresh.

ADR-0011 makes `exercise_types.parentId` and the session item foreign keys
`RESTRICT`. After that, today's seeder would delete all the exercises (that
still succeeds) and then crash on the sections, with the exercises already
gone. So this change has to land first.

The test setup (`tests/setup/db-setup.ts`) runs
`TRUNCATE TABLE exercise_types ... CASCADE` before each service test. It sets
`DATABASE_URL` to `harkka_db_test`, but nothing checks which database the
client actually connected to before the truncate.

## Decision

We will keep `prisma/seed.ts` as a script, but only as a starter set for an
empty database:

- It has no deletes.
- Before writing anything, it checks whether any category or section exists.
  If one does, it prints why and exits without writing.
- All inserts run in one interactive transaction with an explicit timeout,
  so a failure leaves the database as it was. Without that, a half-seeded
  database would make the guard block every later run.
- Category IDs still come from the existing slug-based function, so the
  starter categories keep the IDs the crawler JSON refers to (see ADR-0011).
- The starter data and the function that writes it move to
  `prisma/starterSet.ts`, so tests can run it against the test database.
  `prisma/seed.ts` only runs it and prints the result.

We will add `npm run db:backup`. It writes two files with the same timestamp
to `backups/` (gitignored), or to `$BACKUP_DIR` if set: a `pg_dump` of
`harkka_db`, run through the `harkka-db` container, and a `.tar.gz` of
`public/uploads/`. The README will say:

- Run `npm run db:backup` before any `prisma migrate dev` that offers to
  reset the database.
- `prisma migrate reset` deletes everything, exercises included.
- A new development setup gets real data by restoring a backup: the dump
  and the uploads archive. The README gives the restore commands for both.
  The seed is only a starter set.

We will make the test setup check `current_database() = 'harkka_db_test'`
before the truncate, and throw if it is anything else.

This lands before ADR-0011's `RESTRICT` foreign keys.

## Alternatives considered

- **Baseline data migration.** Move the starter categories and sections into
  a SQL migration (`INSERT ... ON CONFLICT (slug) DO NOTHING` with fixed IDs)
  and delete `seed.ts`. Every `migrate deploy` would then fill a new
  database, production included. Rejected: its main benefit is an empty
  production database that fills itself, and that isn't expected to happen,
  because the current database will be moved at the handover. It would also
  freeze the starter names into migration history, while ADR-0011 makes them
  editable in the app.
- **An idempotent seeder that upserts by slug.** Rejected: every run would
  either overwrite names and links that were edited in the app, or need
  rules for which side wins, field by field. A seeder that touches only an
  empty database needs no such rules.
- **Status quo: keep delete-and-recreate, add a README warning.** Rejected:
  the exercises would stay one `db seed` or `migrate reset` away from being
  lost. After ADR-0011's `RESTRICT` foreign keys, the seeder would also
  delete the exercises and then crash halfway.
- **Back up only the database.** Rejected: 12 exercises embed images from
  `public/uploads/`, which is in neither the database nor git. A restore
  from the dump alone would bring back those exercises with broken images.

## Consequences

### Positive

- `npx prisma db seed` can no longer destroy data. On a database that has
  any category or section, it does nothing.
- A failed seed leaves nothing half-done.
- One command backs up both the database and the uploaded files, and the
  README documents the restore. That is the only protection against
  `migrate reset`.
- The test setup can't truncate any database other than `harkka_db_test`.
- ADR-0011's `RESTRICT` foreign keys can land safely.

### Negative / costs

- The seeder no longer refreshes an existing database. A change to the
  starter set reaches only new, empty databases. Existing databases change
  through the app (ADR-0011) or a deliberate migration.
- The seed and the real data drift apart over time. A new development setup
  that wants real data has to restore a backup.
- Backups are manual. Nothing stops someone from running `migrate reset`
  without one.

### Neutral / follow-ups

- A backup is a full copy of the app's content. The backup folder is
  gitignored and its files shouldn't be committed or shared casually.
- If a production database ever has to start empty, a baseline data
  migration can be reconsidered then.
- The category group creation leaves the seeder when ADR-0011 drops the
  group tables (#67).

## References

- Issue: #66
- Code: `prisma/seed.ts`, `prisma/starterSet.ts`, `scripts/db-backup.sh`,
  `tests/setup/db-setup.ts`, `package.json` (`prisma.seed`, `db:backup`)
- ADR-0002 (crawler import), ADR-0003 (seeded category IDs), ADR-0011
