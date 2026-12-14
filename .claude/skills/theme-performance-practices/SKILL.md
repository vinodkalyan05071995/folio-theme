---
name: theme-performance-practices
description: Shopify's theme performance checklist mapped to how Folio implements it: per-section CSS and ES-module JS built by Vite from frontend/ and loaded only by the sections that need them, the image snippet with eager and fetchpriority rules, no third-party scripts, one load-in animation. Load before any change to layout/theme.liquid <head>, CSS or JS loading, images, or when a Lighthouse score must reach the Theme Store bar (60 performance, 90 accessibility).
---

# Performance practices — Folio

| Shopify guidance | Folio implementation |
|---|---|
| Minimise render-blocking CSS | `layout/theme.liquid` loads only `base.css` and `component-product-card.css`; every section loads its own `section-*.css` or `component-*.css` with `{% render 'vite-tag' with '@styles/sections/section-<name>.scss' %}` at the top of the section file (the generated snippet emits `stylesheet_tag`) |
| Defer JS | All scripts are `<script type="module" src>` (deferred by default), emitted by `{% render 'vite-tag' with '<name>.js' %}`. `theme.js` is the only global, exposed through the generated import map; section scripts import from `@theme` |
| No render-blocking third parties | None bundled. Fonts are Shopify-hosted through `font_picker` and `font_face` in `snippets/css-variables.liquid` |
| Optimise images | `snippets/image.liquid`: `image_url` plus `widths` and an accurate `sizes`; `eager: true` only for the first section's media (sets `loading="eager"` and `fetchpriority="high"`), everything else lazy; placeholder art when blank |
| Reserve space | Cards use `aspect-ratio` from the image shape setting; media wrappers set `--media-ratio`; no layout shift from late images |
| Keep the main thread free | No scroll listeners that read layout each frame; IntersectionObserver for sticky bar, galleries and recently viewed; `debounce` from theme.js for scroll-driven state |
| Limit animation | One load-in moment, `transform` and `opacity` only (see the motion skill) |
| Section Rendering API over reloads | Variant changes, facets, cart and quick view fetch `?section_id=` and swap regions |

## Checklist before shipping a section

1. Its CSS is a separate `frontend/styles/sections/section-<name>.scss` (built to
   `assets/section-<name>.css`) loaded by the section, not added to base.scss,
   unless it is used on every page.
2. Its JS is a module loaded only by that section and registers one custom element.
3. First-section media is eager; everything else is lazy with real `sizes`.
4. No inline `<style>` blocks that repeat per instance; use `{% stylesheet %}` for
   small section-only rules.
5. Run Lighthouse on home, product and collection with real content. Theme Store
   minimum: 60 performance, 90 accessibility, averaged across those pages on
   desktop and mobile.
