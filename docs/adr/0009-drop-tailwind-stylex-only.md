# 0009. Drop Tailwind, use StyleX as the only styling system

- **Status:** Proposed
- **Date:** 2026-05-08
- **Deciders:** janimattiellonen
- **Related:** ADR-0005 (StyleX adoption alongside Tailwind, superseded), spec at `docs/prompts/Tailwind -> Stylex.md`, issue #62

## Context

ADR-0005 introduced StyleX **alongside** Tailwind, on the explicit
assumption that the two would coexist long-term: StyleX for
component-shape and themable surfaces, Tailwind for layout and
one-off utilities. That ADR closes with: _"A future ADR should be
opened if we decide to drop Tailwind entirely."_ This is that ADR.

Living with both has produced friction:

1. **Two mental models per file.** Contributors (and agents) have to
   decide for every element whether to reach for a Tailwind utility
   or a StyleX rule. The boundary is not crisp — `flex` and `gap-4`
   are Tailwind today but could equally be StyleX. The split is
   defensible in theory, fuzzy in practice.
2. **No type safety on the Tailwind side.** Token renames or palette
   changes in `tokens.stylex.ts` propagate via the type system; the
   equivalent Tailwind utilities (`bg-blue-600`, `text-gray-900`) are
   stringly-typed and silently drift from the design tokens.
3. **Duplicated palette.** Colour values exist twice — once in
   `tokens.stylex.ts` as semantic vars, again as raw Tailwind classes
   sprinkled across components. Changing the brand blue requires
   touching both.
4. **Cascade fragility.** ADR-0005 documented the load-bearing
   `useCSSLayers: false` setting required to make StyleX win against
   Tailwind's preflight reset. As long as Tailwind stays, that
   setting stays, and any Tailwind v4 upgrade has to revalidate the
   cascade interaction. Removing Tailwind removes the constraint.
5. **Bundle / build surface area.** Tailwind brings `tailwindcss`,
   `autoprefixer`, `postcss`, `postcss.config.js`, `tailwind.config.ts`,
   and `app/styles/tailwind.css`. None of these are needed once StyleX
   covers everything.

The retrospective work merged in #61 was the last big feature added
on top of the hybrid styling model. With the codebase currently quiet,
this is a good window for the conversion.

## Decision

We will remove Tailwind entirely and use StyleX as the only styling
system in the app.

Concretely:

1. Convert every `className="..."` Tailwind utility in `app/` to an
   equivalent `stylex.create(...)` rule applied via `stylex.props(...)`.
2. Remove `tailwindcss`, `autoprefixer`, and `postcss` from
   `package.json` devDependencies.
3. Delete `tailwind.config.ts`, `postcss.config.js`, and
   `app/styles/tailwind.css`. Drop the `tailwindStyles` link in
   `app/root.tsx`.
4. Add a `breakpoints` consts export to `app/styles/constants.stylex.ts`
   matching Tailwind's defaults that we actually use (`sm: 640px`,
   `md: 768px`, `lg: 1024px`). Components use these as media-query
   thresholds via StyleX's `'@media (min-width: ...)'` keys.
   Exception: a property with **more than one** breakpoint uses literal
   `'@media (min-width: ...)'` strings instead. StyleX makes overlapping
   media queries "last one wins" only when it can read them at compile
   time; `defineConsts` values compile to placeholders, so two of them
   in one property are emitted in arbitrary order and the wrong one can
   win (this broke the layout's `sm`/`lg` padding). An ESLint
   `no-restricted-syntax` rule in `.eslintrc.cjs` flags two
   `breakpoints` keys in one style property.
5. Keep the existing token ladder unchanged: raw scales in
   `constants.stylex.ts`, semantic vars in `tokens.stylex.ts`,
   components consume tokens.
6. Per the spec note: never use shorthand `border` / `borderRadius`
   shorthands that combine multiple sub-properties. Use
   `borderWidth`, `borderStyle`, `borderColor` (and the analogous
   per-side variants) explicitly.
7. Arbitrary one-off Tailwind values (`max-w-[64rem]`,
   `grid-cols-[1fr_auto]`) translate to inline values inside the
   per-component `stylex.create(...)` block — not promoted to
   tokens.
8. `useCSSLayers` stays `false` for now; once Tailwind is gone the
   setting is no longer load-bearing, but flipping it is a separate
   change with its own cascade considerations and is **out of scope**
   for this ADR.
9. Two plain CSS files are the only styles outside StyleX, because
   StyleX can't express global or descendant selectors:
   - `app/styles/reset.css`: a copy of Tailwind v3.4's preflight reset
     with `theme()` values resolved, linked first in `app/root.tsx`.
     The app's look depends on it (sans-serif font, `body` margin,
     heading and list resets, `box-sizing`), and the markdown preview
     stylesheet assumes it too.
   - `app/styles/markdown-content.css`: list styles for markdown
     rendered from the database, whose markup we don't control.
10. Font sizes are paired with line heights: `constants.stylex.ts`
    exports `lineHeight` with the same keys as `fontSize`
    (Tailwind's `text-*` pairs), and a style that sets
    `fontSize.sm` also sets `lineHeight.sm`.
11. Tailwind `focus:ring-*` utilities become the shared
    `focusRing.ring` / `focusRing.ringOffset` styles in
    `app/styles/focusRing.ts`: an outline on `:focus-visible`, the
    same approach as `Button`. Unlike Tailwind's `:focus`, the ring
    no longer shows after a mouse click.

ADR-0005 is updated to `Superseded by ADR-0009`.

## Alternatives considered

- **Keep the hybrid (status quo).** Rejected: documented friction
  above (two mental models, untyped palette, cascade fragility) is
  paid every time a component is touched. The hybrid was always
  framed as transitional in ADR-0005.
- **Keep Tailwind, drop StyleX.** Rejected: would lose the type-safe
  token system and the centralised `Button` variants — both of which
  are the things ADR-0005 added value with. Reverts the direction.
- **Drop the reset and rely on browser defaults plus explicit StyleX
  rules.** Rejected: the browser defaults (serif font, `body` margin,
  heading margins, `content-box` sizing) change every page, and
  StyleX can't target elements globally, so each element would need
  its own rules. A screenshot comparison against `master` showed every
  page changed without a reset.
- **Use `modern-normalize` instead of a preflight copy.** Rejected:
  it keeps the browser's heading sizes, margins and list styles, so
  pages would still differ from the Tailwind version.
- **Migrate to a third option (vanilla-extract, CSS Modules, Panda).**
  Rejected: StyleX is already wired up, already has tokens, and the
  team (one person) already knows it. Switching would be churn for
  churn's sake.
- **Convert files lazily as they're touched.** Rejected: leaves the
  codebase in a hybrid state indefinitely. The whole point is to
  collapse to one system. A focused conversion PR is finite work
  with a clear end state.
- **Convert in many small PRs.** Rejected: the project is solo and
  the conversion is mechanical. One PR with logical commits (config
  /root cleanup, then components, then pages) reviews more cleanly
  than five trickle-PRs that each leave the app in a half-converted
  state.

## Consequences

### Positive

- One styling system. Every visual decision is type-checked, every
  colour goes through `tokens.stylex.ts`.
- The `useCSSLayers: false` cascade hack stops being load-bearing.
- `package.json` loses three devDependencies; the build loses the
  PostCSS / Tailwind step entirely.
- Token renames now have full coverage — no untyped Tailwind classes
  silently lagging behind.
- The "when do I use which?" decision goes away.

### Negative / costs

- Large mechanical PR touching ~26 files. Risk of subtle visual
  regressions. Mitigated by an automated screenshot and
  computed-style comparison against `master` (all pages in #62 plus
  the forms, at 1280px and 375px wide) before merge.
- StyleX is more verbose than a Tailwind class string for one-off
  utilities. Component files grow; `stylex.create({ ... })` blocks
  at the bottom of each file get larger.
- StyleX's `@media` syntax is more boilerplate than Tailwind's
  `lg:` prefix. Each responsive rule becomes
  `{ default: ..., '@media ...': ... }`.
- Two plain CSS files (`reset.css`, `markdown-content.css`) live
  outside StyleX and its type checking. They are small and change
  rarely.
- Multi-breakpoint properties repeat literal media-query strings
  instead of using the `breakpoints` consts (see Decision 4).

### Neutral / follow-ups

- `useCSSLayers` can be flipped back to `true` (the StyleX default)
  in a follow-up once we have confidence no other CSS is competing
  for the cascade. Not in this ADR.
- If some other utility-CSS need re-emerges later (e.g. third-party
  embed CSS conflicts), a future ADR can revisit. Removing Tailwind
  is reversible — adding it back is `npm install` + a config file.
- A `Card` or other shared component may emerge naturally during the
  conversion as repeated patterns surface. Extract opportunistically;
  not a goal of this ADR. A shared `Heading` component is tracked in
  #63.

## References

- Spec: `docs/prompts/Tailwind -> Stylex.md`
- Superseded ADR: `docs/adr/0005-stylex-adoption.md`
- Issue: [#62](https://github.com/janimattiellonen/Harkkapankki/issues/62)
- PR: #TBD
- Code: `vite.config.ts`, `app/styles/tokens.stylex.ts`,
  `app/styles/constants.stylex.ts`, `app/styles/reset.css`,
  `app/styles/markdown-content.css`, `app/styles/focusRing.ts`,
  `app/root.tsx`, `.eslintrc.cjs`, `tailwind.config.ts`,
  `postcss.config.js`, `app/styles/tailwind.css`
