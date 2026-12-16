# Folio — design direction v2: modern grotesk + bento (working name)

Target merchant: contemporary fashion, lifestyle, beauty and design-object brands
(20–300 products) who want a store that feels like a current product site, not a
template. Must not read as Sublime, Flawless or Horizon.

## Identity in one line

A page built from rounded tiles of color and image — a bento of content — set in
a heavy, characterful grotesk, with generous radius and quiet, responsive motion.

## Signature devices

1. **Bento grid** (`sections/bento.liquid`): merchants compose tiles (image, text,
   product, collection, video) with desktop width/height and mobile size, each in
   its own color scheme. This is the hero of the theme.
2. **Panels**: any section whose color scheme differs from the page renders as a
   rounded card inset from the viewport edge (`.section-style-panels`). The page
   reads as stacked tiles, not full-bleed bands.
3. **Color-block schemes**: 7 schemes — Base, White, Ink, Sky, Butter, Mint, Cobalt.
   Tiles mix them; text never sits on a color that fails contrast.
4. **Floating UI**: drawers and dialogs are inset rounded sheets; the header is a
   rounded bar that floats over content on scroll.

## Tokens (all in `snippets/css-variables.liquid` and `frontend/entrypoints/base.scss`)

- Display: **Bricolage Grotesque** 700, tight tracking (-0.045em), line-height ~0.95.
  No italics (the family has none).
- Text/UI: **Instrument Sans** 400/500/700.
- Radii: `--radius-sm` 8, `--radius-md` 16 (media, cards), `--radius-lg` 28 (tiles,
  panels, drawers), all scaled by the "Corner style" setting. Buttons are pills.
- Colors: `--color-background/foreground/foreground-muted/accent/surface/button/
  button-text/border/hairline` from the active scheme. Accent is cobalt `#3346F5`.
  Also per scheme: `--color-button-hover(-text)`, `--color-button-secondary(-hover,
  -hover-text)`, `--color-input(-text)`, `--color-control(-icon, -hover, -hover-icon)`
  for buttons over images, and `--color-sale-price`. Blank ones fall back to the scheme's
  base colors in `css-variables.liquid`.
- Spacing: `--space-1..10` (4px base). Section rhythm `--section-spacing`.
- Grid: `.page-width`, `.grid-12`, `.bento` (+ `--tile-span`, `--tile-rows`,
  `--tile-span-mobile`, `--tile-rows-mobile`), `.product-grid`.
- Components: `.button`, `.button--secondary`, `.icon-button`, `.tag` (rounded
  label, sentence case), `.badge`, `.media` (rounded), `.product-card`, `.drawer`,
  `.rte`, `.caption`.

## Rules

- No all-caps labels, no numbered 01/02 markers unless content is a sequence, no
  '→' glyphs in button text, no soft grey drop shadows under every card, no
  gradient washes as decoration (image scrims are fine).
- Motion: one load-in moment (first bento/cover); everything else answers user
  action (hover lift/scale on media, drawer slide). Honor reduced motion.
- Theme blocks nest at most 3 levels deep.
- Mobile-first; every section must survive long titles, missing images and
  2–3 instances on one page.
