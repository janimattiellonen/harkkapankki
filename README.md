# Harkkapankki

A system for creating disc golf training programs.

- 📖 [Remix docs](https://remix.run/docs)

## Development

Run the dev server:

```shellscript
npm run dev
```

Restart the dev server after `npx prisma migrate dev` or `npx prisma generate`.
The server loads the Prisma client once and keeps it through hot reloads
(`app/utils/db.server.ts`), so until a restart it still uses the old schema.
For example, after a column becomes nullable, reading a row with a null in it
fails with `Error converting field "…" of expected non-nullable type`.

## Database Access

### Docker Container Access

To access the PostgreSQL container:

```bash
# Access the container's shell
docker exec -it harkka-db bash

# Access psql directly
docker exec -it harkka-db psql -U postgres -d harkka_db
```

### Database Connection Details

- Host: localhost
- Port: 5434 (external port)
- Database: harkka_db
- Username: postgres
- Password: postgres

### Common Database Commands

```sql
-- List all tables
\dt

-- Connect to database
\c harkka_db

-- Describe table
\d exercises

-- Basic query
SELECT * FROM exercises;
```

### Using External Tools

You can connect to the database using tools like pgAdmin or DBeaver with these settings:

- Host: localhost
- Port: 5434
- Database: harkka_db
- Username: postgres
- Password: postgres

## Database backups

The exercises, practice sessions and seasons exist only in the database.
The images in exercise texts exist only in `public/uploads/`. Neither is in
git, so back up both before anything risky.

### Make a backup

```sh
npm run db:backup
```

It writes two files with the same timestamp into `backups/`:

- `harkka_db-<timestamp>.dump`: the whole `harkka_db` database
- `harkka_db-<timestamp>-uploads.tar.gz`: the `public/uploads/` folder

`backups/` is gitignored. To write somewhere else, set `BACKUP_DIR`, for
example `BACKUP_DIR=~/Backups/harkka_db npm run db:backup`. A backup is a full
copy of the app's content, so don't commit it or share it casually.

Make a backup:

- before any `npx prisma migrate dev` that offers to reset the database.
  Answer no until you have one.
- before `npx prisma migrate reset`. It deletes everything, exercises
  included.

### Restore a backup

Restoring replaces the current data and uploaded files. If they have anything
you want to keep, make a backup first.

Stop the dev server, because the database can't be dropped while the app is
connected to it. Then run these from the project root, with `TS` set to the
backup's timestamp:

```sh
TS=20261209-120000

docker exec harkka-db dropdb -U postgres --force --if-exists harkka_db
docker exec harkka-db createdb -U postgres harkka_db
docker exec -i harkka-db pg_restore -U postgres -d harkka_db --exit-on-error < backups/harkka_db-$TS.dump

rm -rf public/uploads
tar -xzf backups/harkka_db-$TS-uploads.tar.gz -C public

npx prisma migrate deploy
```

`pg_restore` prints nothing when it succeeds. `prisma migrate deploy` applies
any migrations that are newer than the backup.

On a new machine, run `npm install` and `docker compose up -d db` first. A
new development setup gets the real data this way, not from the seed.

### The seed

`npx prisma db seed` fills an empty database with the starter categories,
sections, section durations and section links. It has no exercises, practice
sessions or seasons. If the database already has a category or a section, it
writes nothing, so running it on a database with real data is safe. Prisma
also runs it after `prisma migrate reset`. See
[ADR-0010](./docs/adr/0010-seeder-as-guarded-starter-set.md).

After that, the categories are edited in the app under Harjoitustyypit
(`/exercise-types`), and what each section covers under Osiot (`/sections`).
A category can be deleted only when no subcategories, exercises or session
items refer to it ([ADR-0011](./docs/adr/0011-app-managed-category-tree-and-whole-branch-sections.md)).

## Deployment

First, build your app for production:

```sh
npm run build
```

Then run the app in production mode:

```sh
npm start
```

Now you'll need to pick a host to deploy it to.

### DIY

If you're familiar with deploying Node applications, the built-in Remix app server is production-ready.

Make sure to deploy the output of `npm run build`

- `build/server`
- `build/client`

## Scripts

The project includes several utility scripts for managing content and maintaining the database. See [scripts/README.md](./scripts/README.md) for detailed documentation.

**Quick reference**:

- `npm run db:backup` - Back up the database and uploaded files (see [Database backups](#database-backups))
- `npm run insert-exercises -- <json-file> <type-id>` - Import exercise content
- `npx tsx scripts/regenerate-slugs.ts` - Regenerate all slugs
- `npx tsx scripts/test-slugs.ts` - Test slug generation
- `npm run crawler -- <html-file>` - Parse HTML content

## Styling

Styling uses [StyleX](https://stylexjs.com/). See `docs/adr/0009-drop-tailwind-stylex-only.md` for the conventions.
