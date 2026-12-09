-- Give every session item with an exercise its exercise's category (#68,
-- ADR-0011). From now on the app keeps them equal; this aligns the items that
-- already exist. It is one statement, so if an update would break the unique
-- key, it fails as a whole and changes nothing: fix the colliding rows by
-- hand, run `npx prisma migrate resolve --rolled-back <this migration>` and
-- migrate again. Don't accept a reset if `prisma migrate dev` offers one.
UPDATE "practice_session_section_items" AS item
SET "exercise_type_id" = exercise."exercise_type_id",
    "updated_at" = now()
FROM "exercises" AS exercise
WHERE item."exercise_id" = exercise."id"
  AND item."exercise_type_id" <> exercise."exercise_type_id";
