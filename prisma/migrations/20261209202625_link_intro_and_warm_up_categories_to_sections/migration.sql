-- Link the Alku and Alkulämmittely categories to their own sections, so
-- their exercises can be picked (#67, ADR-0011). This is a one-off data fix,
-- not a step towards baseline data in migrations (ADR-0010). It matches by
-- slug, so on an empty database it inserts nothing, and it skips a link that
-- already exists.
INSERT INTO "section_exercise_types" ("id", "section_id", "exercise_type_id", "updated_at")
SELECT gen_random_uuid()::text, s."id", et."id", now()
FROM (
  VALUES
    ('introduction', 'introduction'),
    ('warm-up', 'warm-up')
) AS link (section_slug, exercise_type_slug)
JOIN "sections" s ON s."slug" = link.section_slug
JOIN "exercise_types" et ON et."slug" = link.exercise_type_slug
ON CONFLICT ("section_id", "exercise_type_id") DO NOTHING;
