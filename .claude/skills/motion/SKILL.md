---
name: motion
description: Motion rules and tokens for Folio. One load-in moment per page, everything else answers a user action. Covers --duration-* and --ease-* tokens, the first-section stagger, hover lifts, dialog and details tweens, and reduced-motion handling. Load before adding any animation, transition, hover effect or timing value; never invent curves or durations.
---

# Motion — Folio

The design direction (`docs/design-direction.md`) allows exactly one load-in
moment per page: the first bento or cover staggers its tiles in. Everything else
moves only in response to the user: hover lift on media, drawers sliding, details
tweening, slides changing.

## Tokens (frontend/entrypoints/base.scss)

| Token | Value | Use |
|---|---|---|
| `--duration-short` | 160 ms | colour, opacity, icon rotation |
| `--duration-medium` | 320 ms | drawers, popovers, transforms |
| `--duration-long` | 700 ms | the single load-in, media zoom |
| `--ease-out` | cubic-bezier(0.2, 0.7, 0.1, 1) | anything entering or settling |
| `--ease-in` | cubic-bezier(0.5, 0, 0.9, 0.4) | anything leaving |

Never write a literal duration or curve in section CSS.

## Patterns

- Load-in: `.js .shopify-section--bento:first-child .tile { animation: tile-in
  var(--duration-long) var(--ease-out) both; }` with 80 ms steps. Only the first
  section. Theme blocks arrive wrapped in `.shopify-block`, so stagger selectors
  target `.bento > :nth-child(n) .tile`.
- Hover lift: `transform: scale(1.03)` on media inside `@media (hover: hover)`,
  with `:focus-within` parity for keyboard users.
- Dialogs: `drawer-in` on `[open]`, `drawer-out` on `[closing]` (see the drawer skill).
- Details: height tween from theme.js on `details-animate`.
- Progress: the active slideshow bar fills over the autoplay interval.

## Reduced motion

Wrap every keyframe animation in `@media (prefers-reduced-motion: no-preference)`.
Scripts call `prefersReducedMotion()` from theme.js and pass `behavior: 'auto'` to
scrolls, skip tweens, and close dialogs immediately. The global kill switch in
base.css is a safety net, not a substitute.

## Do not

- Fade-and-slide-up every section on scroll.
- Add hover transitions to every card.
- Use `transition: all`; list the properties.
- Animate layout properties; use `transform` and `opacity`.
