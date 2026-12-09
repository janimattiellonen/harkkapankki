#!/usr/bin/env bash
# Backs up the local database and the uploaded files (ADR-0010).
#
# Writes two files with the same timestamp:
#   harkka_db-<timestamp>.dump            the whole harkka_db database (pg_dump)
#   harkka_db-<timestamp>-uploads.tar.gz  the public/uploads folder
#
# They go to backups/ in the project root (gitignored), or to $BACKUP_DIR.
# See "Database backups" in README.md for how to restore them.
set -euo pipefail

cd "$(dirname "$0")/.."

container=harkka-db
database=harkka_db
dir="${BACKUP_DIR:-backups}"
timestamp=$(date +%Y%m%d-%H%M%S)
dump="$dir/$database-$timestamp.dump"
uploads="$dir/$database-$timestamp-uploads.tar.gz"

mkdir -p "$dir"

# Write to .partial files first, so a failed run never leaves a file that
# looks like a finished backup.
trap 'rm -f "$dump.partial" "$uploads.partial"' EXIT

# pg_dump runs inside the container, so its version matches the server.
docker exec "$container" pg_dump -U postgres -d "$database" -Fc > "$dump.partial"
# Fails if the dump can't be read back.
docker exec -i "$container" pg_restore --list < "$dump.partial" > /dev/null
mv "$dump.partial" "$dump"

# COPYFILE_DISABLE keeps macOS metadata files out of the archive.
COPYFILE_DISABLE=1 tar -czf "$uploads.partial" -C public uploads
mv "$uploads.partial" "$uploads"

counts=$(docker exec "$container" psql -U postgres -d "$database" -At -F ' ' -c \
  "select (select count(*) from exercises), (select count(*) from practice_sessions)")
read -r exercises sessions <<< "$counts"
# grep -c exits 1 on zero matches (fresh checkout), which set -e would turn into a failure.
files=$(tar -tzf "$uploads" | grep -cv -e '/$' -e '/\.gitkeep$' || true)

echo "Backed up $database ($exercises exercises, $sessions sessions) and $files uploaded files:"
ls -lh "$dump" "$uploads" | awk '{ print "  " $5 "\t" $NF }'
