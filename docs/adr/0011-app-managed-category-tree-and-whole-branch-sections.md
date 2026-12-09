# 0011. App-managed category tree, whole-branch sections, no category groups

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** janimattiellonen
- **Related:** issues #67, #68, #69, #70; ADR-0003 (UUID part superseded); ADR-0010; PR #46 (`docs/19`); `docs/9 - Select exercises.txt:155-163`; `docs/12 - Phase 3 Database Implementation.md`

## Context

"Category" means three different things in the database. Making a new kind
of exercise usable means updating all three by hand, and if one is missed,
the category quietly disappears from a form.

1. **Exercise types:** the `exercise_types` tree (via `parentId`), with
   fi/en translations. The UI calls them categories.
2. **Category groups:** `exercise_type_groups` and its members decide which
   categories a form offers. The idea came from
   `docs/9 - Select exercises.txt:155-163`: one group for the exercise form
   and one for the session form, so that an "Introduction" category could
   appear only in the session form. It was built in phase 3
   (`docs/12 - Phase 3 Database Implementation.md`). Only the
   `exercise-form` group is read. The `practice-session-form` group isn't
   read anywhere. The design was never recorded as an ADR.
3. **Sections:** `sections` and `section_exercise_types`, the five fixed
   parts of a session. A link covers exactly one category. The session form,
   the auto-generator, the season hints and the coverage page all read the
   links.

All of it is created by `prisma/seed.ts`, and none of it can be changed in
the app.

The visible failure, as of 2026-12-04:

- The Alku section links to OB-säännöt and Heittojärjestys, not to Alku.
  Tietoiskut, the one exercise on Alku itself, can't be picked in any
  session. Alku isn't in the `exercise-form` group either, so Tietoiskut's
  edit form has no option for its own category, and it can't be saved
  without moving it.
- The Alkulämmittely section links to Motoriikkaharjoitteet, Lihaskunto and
  Voimaharjoitteet. The Alkulämmittely category (slug `warm-up`, under
  Oheisharjoitteet) isn't linked.

The same design causes other problems:

- The forms and the filter assume a fixed depth. The category path stops at
  three levels and is fetched once per exercise.
- Deleting a category cascades to its session items, and its subcategories
  quietly become top-level categories.
- Session items store both a category and an exercise. Moving an exercise
  leaves its items on the old category.
- The session form allows an item without an exercise only for categories
  that have no exercises, while the generator writes such items for any
  category.
- ADR-0003 calls the category IDs UUID v5. They are actually a SHA-1 of the
  namespace string concatenated with the slug, formatted as a UUID, not
  RFC 4122 v5.

Constraints:

- The tree is usually 2 levels deep, sometimes 3, with no hard limit.
- Section names stay fixed. The coach chooses which categories each section
  contains.
- Coaches plan placeholder items without a specific exercise ("some
  Tekniikka").
- The exercises are the data to protect (ADR-0010).
- There's no login until the junnufriba.fi handover.

## Decision

### Category tree

- Categories form one tree of any depth, owned by the app. One query loads
  the whole tree. Paths, indentation and branches are built in code.
- The three group tables and `groupSlug` are dropped. The exercise form, the
  edit form and the exercise list filter show the whole indented tree, and
  any category can hold exercises.
- In the exercise list filter, ticking a category selects its whole branch.
- Categories sort alphabetically by displayed name (`localeCompare` with the
  server locale) at every level. This display order is not a teaching order
  (see Consequences).
- The Finnish name is required and the English name is optional. A missing
  translation falls back to the Finnish name, not the slug.

### Identity

- The slug is the stable key for people and scripts. It is generated once
  from the Finnish name with `slugify` and `makeUniqueSlug`, shown
  read-only, and never changed on rename.
- New categories get random UUIDs. The 18 seeded categories keep their IDs,
  and the starter set (`prisma/starterSet.ts`) keeps the function that
  produces them, so the crawler JSON still matches a freshly seeded
  database.
- `scripts/insert-content.ts` accepts a category slug or an ID, both on the
  command line and as `exerciseTypeSlug` in the JSON.
- This supersedes the UUID part of ADR-0003. Its i18n part stays in force.

### Sections

- Linking a category to a section means its whole branch, including
  subcategories added later.
- A section's eligible categories are the union of its branches, so each
  counts once. The session form's first dropdown (indented), the generator,
  the hints and the coverage page all use that union.
- Overlap is allowed, both within a section and across sections. The
  generator excludes exercises already picked for earlier sections of the
  same session.
- Item labels come from the full category list. Per-section coverage also
  counts items whose category is no longer eligible.
- A section editor ticks categories per section:
  - A category covered by a ticked ancestor shows as checked and disabled
    ("included via X").
  - The form starts from the minimal set of links, and saving stores only
    that set. Loading the editor never writes.
- A migration of its own links the Alku and Alkulämmittely categories to
  their sections by slug (`ON CONFLICT DO NOTHING`, so it does nothing on an
  empty database). The seeder gets the same links. This is a deliberate
  one-off data fix, not a step towards baseline data migrations (ADR-0010).

### Session items

- An item's category always equals its exercise's category:
  - The session form's second dropdown lists only the chosen category's own
    exercises.
  - The server derives the category from the exercise instead of trusting
    the form.
  - One helper builds the items for all three writers.
  - A Zod schema validates `selectedItems`.
- The exercise is optional for every category. The form and the server
  block a second item without an exercise for the same category in a
  section. A plain unique key can't, because Postgres treats NULLs as
  distinct.
- When an exercise moves to another category, its session items follow in
  the same transaction. Every category change, future bulk moves included,
  goes through one shared function. A one-off migration aligns the items
  that already exist.

### Deleting

- A category can be deleted only when it is empty: no subcategories, no
  exercises and no session items, including items without an exercise. The
  UI says what's in the way, and a P2003 error from the database shows the
  same message instead of a 500.
- `exercise_types.parentId`, session item → category and session item →
  section become `ON DELETE RESTRICT`. Section links and translations keep
  `CASCADE`.

## Alternatives considered

**Session form**

- **The second dropdown lists every exercise in the branch** (pick
  Tekniikka and see the Rystyheitto exercises too). Rejected: the item would
  be stored on Tekniikka while its exercise is in Rystyheitto, and coverage
  would count it under the wrong category. It's possible later as a
  form-only change that still stores the exercise's own category.
- **The first dropdown shows only leaves and categories with their own
  exercises.** Rejected: the list would change as the data changes. A
  category that gains a subcategory and loses its exercises would drop out,
  and its existing items without an exercise would show raw IDs.
- **An exercise stays required for categories that have exercises (today's
  rule).** Rejected: whether "some X" can be planned would depend on whether
  X happens to have exercises. The generator already writes items that the
  form can't create.

**Session items**

- **Items keep their original category when an exercise moves.** Rejected:
  it breaks the rule. Coverage would count the exercise under a category it
  no longer belongs to, and the edit form would show a pair that can't be
  created anywhere.
- **Stop storing the category on items that have an exercise.** Rejected:
  today, when an exercise is deleted (`SetNull`), its item survives as an
  item without an exercise because it stored the category. Without the
  stored category, it would be left with neither.
- **Enforce one item without an exercise per category and section in the
  database, with a partial unique index or `NULLS NOT DISTINCT`.**
  Rejected: Prisma's schema can't express either, so it would be
  hand-written SQL outside `schema.prisma`. With one coach editing at a
  time, the form and server check is enough.

**Deleting**

- **"Delete and move everything to category X".** Deferred: it's a
  noticeably bigger feature. Until then, a used category can be renamed or
  unlinked instead. It can be revisited, together with a "hidden" flag, if
  retiring a used category becomes a real need.

**Identity**

- **Derive IDs from the slug for new categories too.** Rejected: nothing
  needs to compute an ID when scripts can look up the slug, and it would
  spread an unusual hash function further.
- **The slug changes when the category is renamed.** Rejected: scripts that
  use slugs would break after a rename.

**Category groups**

- **Keep a "shown in the exercise form" setting**, as an editable group or
  a per-category flag. Rejected: it only helps if some categories must never
  hold exercises, and once the exercise is optional everywhere, none are
  like that.
- **Keep the group tables but stop reading them.** Rejected: dead tables and
  dead code for no benefit.

**Sections**

- **Forbid a category in more than one section, or forbid overlap
  entirely.** Rejected: both the section editor and moving a category would
  have to enforce the rule and could refuse an edit. Taking the union and
  excluding exercises already picked in the session takes a few lines each.

**Status quo**

- **Fix Alku and Alkulämmittely in the seeder.** Rejected: the seeder no
  longer touches an existing database (ADR-0010), and the next new category
  would hit the same three-places problem.

## Consequences

### Positive

- Two things decide where a category appears: its place in the tree and the
  section links. A new category works in the forms and the filter, and in
  its section when an ancestor is linked, with no further steps.
- Tietoiskut, Alku and Alkulämmittely work.
- Coverage and hints stay accurate when exercises move or links change.
- A delete can no longer silently remove session history or move
  subcategories to the top level.
- The exercise list runs fewer queries (no per-exercise path query).

### Negative / costs

- It's five PRs of work (#66–#70). They touch the session form, the
  generator, the hints, the coverage page, both exercise forms and the
  filter, and add two editors.
- A category with history can't be retired yet, only renamed or unlinked.
- Moving an exercise rewrites the category on past session items, so the
  coverage of past seasons changes. That's what you want when a move fixes a
  wrong categorisation.
- An item can sit in a section whose branches no longer include its category
  (after a move or an unlink). It stays visible in coverage and the edit form
  keeps it, but the session form can't create such an item again.
- The app has no login, so anyone who can reach it can edit categories and
  sections, just as they can already edit exercises and sessions. That's
  accepted until the junnufriba.fi handover.
  The empty-only delete rule and `RESTRICT` limit the damage.

### Neutral / follow-ups

- **PR #46 (`docs/19`, phase 4) must be revised before phase 4 starts.** It
  plans a `position` on `SectionExerciseType` as the teaching order:
  - With whole-branch links, one link covers many categories, so a position
    on the link can't order the categories inside it.
  - It also plans to seed a default ordering, which a seeder that runs only
    on an empty database (ADR-0010) can't do for existing databases.

  The teaching order needs a home of its own, for example a table of
  section, category and position. It is separate from the alphabetical
  display order decided here.

- A manual display order can be added later if alphabetical isn't enough.
- A "hidden" flag (out of the dropdowns and the generator, kept in labels and
  coverage) or merge-and-delete can be added if retiring a used category
  becomes a real need.
- The second dropdown could later browse the whole branch while still
  storing the exercise's own category.

## References

- Issues: #67 (tree and groups, carries this ADR), #68 (session items), #69 (whole-branch sections), #70 (category editor)
- ADR-0003, ADR-0010
- `docs/9 - Select exercises.txt:155-163`, `docs/12 - Phase 3 Database Implementation.md`
- PR #46 (`docs/19 - phase 4 progression scoping.md`)
- Code: `prisma/schema.prisma`, `prisma/seed.ts`, `prisma/starterSet.ts`, `app/services/seasons.server.ts`, `app/services/sections.server.ts`, `app/services/sessionAutoGenerator.server.ts`, `app/services/exerciseTypes.server.ts`, `app/components/PractiseSessionSection.tsx`, `app/hooks/useExerciseFilters.ts`, `scripts/insert-content.ts`
