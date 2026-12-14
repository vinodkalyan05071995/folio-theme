# Rule: definition of done for a section

`build-lead` builds to this list and `section-qa` checks against it. A section
is not done until every line holds. Neither agent may relax a line; if one
cannot be met, it is reported as a residual gap, not silently dropped.

## Theme Store

- Nothing in the section violates `.claude/rules/theme-store-requirements.md`
  (no external scripts, no app-like features, no fake urgency, settings copy
  per §14, images responsive per §17).
- Content stress cases from the `shopify-theme-store-checklist` skill pass:
  multiple instances, long titles, every image ratio, rich-text inputs, blank
  image settings.

## Folio identity

- Reads as Folio, per `docs/design-direction.md`: rounded tiles and panels,
  Bricolage Grotesque display type, color-block schemes, quiet motion. It must
  not read as Sublime, Flawless or Horizon even when one was the reference.
- None of the design-direction "Rules" are broken: no all-caps labels, no
  `→` in button text, no decorative gradients or soft drop shadows, one
  load-in moment only.

## Design fidelity

- Mobile (390), tablet (768) and desktop (1440) renders match the reference
  for that viewport: element order, presence, alignment, spacing rhythm,
  type scale and weight, colors, media aspect ratio and radius.
- Every state shown in the reference exists: hover, focus, active, empty,
  loading, error, open/closed.
- Built mobile-first: base rules for phones, then `@media (min-width: 750px)`
  and `(min-width: 1100px)`. No `max-width` queries in new CSS.
- No horizontal overflow at any of the three viewports.

## Settings

- The schema contains exactly the settings the design or spec calls for, in
  the order the design presents them top to bottom: nothing speculative,
  nothing missing. Repeated items are blocks, not fixed slots.
- Every setting is wired end to end: schema → `locales/en.default.schema.json`
  → Liquid → CSS variable or class. An id that no Liquid reads is a bug.
- Toggling each setting visibly changes the render.
- Top/bottom padding follows `.claude/rules/section-spacing.md` exactly.
- Settings copy follows §14 of the Theme Store rule (sentence case, no `&`,
  approved terminology).

## Code

- Liquid in `sections/<name>.liquid` (or `blocks/` for theme blocks).
- CSS in `frontend/styles/sections/section-<name>.scss` (plain CSS syntax, no
  nesting tricks), built by Vite into `assets/section-<name>.css` unminified and
  loaded at the top of the section with
  `{% render 'vite-tag' with '@styles/sections/section-<name>.scss' %}`. A few
  small section-only rules may live in a `{% stylesheet %}` block instead. Tokens
  come from `var(--…)` in `frontend/entrypoints/base.scss` /
  `snippets/css-variables.liquid`, not literals. Never edit `assets/` by hand.
- JS, if any, in `frontend/entrypoints/<name>.js` as an ES module custom element
  loaded with `{% render 'vite-tag' with '<name>.js' %}`, importing shared helpers
  from `@theme`. The tag is added to the `display: block` list in
  `frontend/entrypoints/base.scss`. New entrypoints need `npm run build` (or the
  running `npm run dev` watcher) to regenerate `snippets/vite-tag.liquid` and
  `snippets/importmap.liquid`.
- JS targets elements by plain attribute (`.claude/rules/js-query-selectors.md`).
- Every user-facing string goes through `| t` with a key in `locales/`.
- Images follow the `image-optimization` skill: rendered through
  `snippets/image.liquid`, accurate `sizes`, eager + high priority only above
  the fold. Blank images use the color placeholder set
  (`.claude/rules/placeholder-svg-color-set.md`), cycled.
- Re-initializes cleanly on `shopify:section:load` (connect/disconnect
  callbacks clean up observers and listeners) and can be added, removed,
  duplicated and re-added in the theme editor.
- `shopify theme check` reports zero offenses and `validate_theme` passes.

## Accessibility (WCAG 2.2 AA)

- Semantic landmarks and heading order; one `<h2>`-level heading per section
  unless the design says otherwise.
- Every interactive element is reachable and operable by keyboard, with a
  visible focus indicator (never `outline: none` without a replacement).
- Images have `alt` from a setting or the image's own alt; decorative images
  have `alt=""`.
- Icon-only buttons have `aria-label` via `| t`.
- Text contrast ≥ 4.5:1 (3:1 for large text and UI parts) in every color scheme
  the section can take.
- Touch targets ≥ 24 × 24 CSS px.
- Motion respects `prefers-reduced-motion`; anything that moves on its own for
  more than 5 seconds has a pause control.
- **Focus trapping** for anything that overlays the page: use the `drawer`
  skill's native `<dialog>` contract. On open focus moves inside; Tab cycles
  within it; Escape closes; focus returns to the opener.
- Expand/collapse controls carry `aria-expanded`; tab lists follow the WAI-ARIA
  tabs pattern; live regions announce async results.

## Verification

- `section-qa` has run its browser pass at 390/768/1440 and returned PASS, or
  every remaining finding is listed as a residual gap.
- Console is clean apart from the known Shopify Subscriptions embed error on
  product pages.
