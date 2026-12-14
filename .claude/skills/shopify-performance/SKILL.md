---
name: shopify-performance
description: Use when working on images, JavaScript, CSS, or any performance
  concern in a Shopify theme. Triggers on "performance", "Lighthouse", "Core
  Web Vitals", "LCP", "CLS", "image", "lazy load", "defer", "async", "CSS",
  "JS bundle", or any asset/<head>/<script> changes. Theme Store enforces
  performance requirements — load this skill for any perf-adjacent work.
---

# Shopify Theme Performance

> For Shopify's official checklist mapped to this theme, and the Lighthouse CI gate,
> load `theme-performance-practices`.

## Use this skill when

- Writing image markup
- Adding/editing JavaScript or CSS
- Modifying `layout/theme.liquid`'s `<head>`
- Investigating slow pages
- Preparing a theme for Theme Store submission (perf is enforced)

## The targets that matter

Theme Store entries are evaluated on Core Web Vitals across product,
collection, and home page templates. The historical bar for Shopify-built
themes is high — Dawn-family themes hit Lighthouse 90+ on mobile. Aim for:

- **LCP** ≤ 2.5s on mobile (mid-tier device, 4G)
- **CLS** ≤ 0.1
- **INP** ≤ 200ms
- **JS** kept small; one bundle per concern, not many
- **No render-blocking external resources**

The Shopify CLI's Lighthouse audit (`shopify theme dev` + Lighthouse) is
the proxy for what reviewers see.

## Images — the single biggest LCP lever

Always use `image_url` + `image_tag` (never raw `<img>` for theme assets,
never deprecated `img_url`):

```liquid
{{
  product.featured_image
  | image_url: width: 1500
  | image_tag:
    loading: 'lazy',
    sizes: '(min-width: 750px) 50vw, 100vw',
    widths: '275, 550, 750, 1100, 1500, 2200',
    alt: product.featured_image.alt | escape
}}
```

This generates a responsive `<img>` with `srcset`, `sizes`, `width`,
`height`, `loading`, and the right CDN URL.

### LCP image rules

- **The hero/LCP image is `loading: 'eager'` and `fetchpriority: 'high'`** —
  never lazy. Lazy-loading the LCP image is the #1 perf mistake in
  Shopify themes.
- **Below-the-fold images: `loading: 'lazy'`** (the default for
  `image_tag`).
- **Always provide `widths` and `sizes`** so the browser picks the right
  variant.
- **Always set `width` and `height` attributes** (image_tag does this
  automatically) to prevent CLS.
- **`alt` is required** for accessibility. For decorative images, use
  `alt: ''`.

### Don't host images outside Shopify's CDN

Theme Check flags `Use of non-Shopify domains for assets` as an error.
Every image referenced by the theme must come from `cdn.shopify.com` via
filters like `asset_url` or `image_url`. Decorative SVGs go in
`assets/` and are referenced via `asset_url`.

## JavaScript

### The cardinal rules

- **No render-blocking JS.** All `<script>` tags use `defer` or `type="module"`
  (which implies defer):
  ```html
  <script src="{{ 'theme.js' | asset_url }}" defer></script>
  ```
- **No external JS hosts.** Self-host or use Shopify's CDN. No
  `cdn.jsdelivr.net`, no `unpkg.com`, no jQuery from Google.
- **No jQuery.** Modern Shopify themes don't use it. Use vanilla JS or
  Web Components.
- **Hydrate per-section, not globally.** Listen for `shopify:section:load`
  and re-bind. Don't assume `DOMContentLoaded` is the only entry point.

### How to structure theme JS

- `assets/theme.js` — global, defer-loaded. Web Components and utilities
  used across pages.
- Component-scoped JS as ES modules: each interactive section can have
  its own `<script type="module">` inline at the bottom of the section,
  or a separate module file in `assets/`.
- **Custom Elements / Web Components** are the idiomatic pattern in
  modern Shopify themes (Horizon uses them extensively). One element per
  interactive UI piece: `<product-form>`, `<cart-drawer>`,
  `<slideshow-component>`.

```js
// assets/cart-drawer.js
class CartDrawer extends HTMLElement {
  connectedCallback() {
    this.addEventListener('click', this.handleClick);
  }
  handleClick = (e) => { /* ... */ };
}
customElements.define('cart-drawer', CartDrawer);
```

```liquid
{# In a section or snippet #}
<cart-drawer>
  <!-- markup -->
</cart-drawer>
<script src="{{ 'cart-drawer.js' | asset_url }}" defer></script>
```

This pattern auto-handles `shopify:section:load`: when a section
re-renders, the new `<cart-drawer>` element's `connectedCallback` fires
naturally.

### What NOT to do

- ❌ `<script src="..."></script>` without `defer`
- ❌ Inline `<script>` blocks with logic (some inline boot is OK; logic
  belongs in modules)
- ❌ Loading third-party libraries (analytics, chat, reviews) from the
  theme — those are app blocks' responsibility
- ❌ Polling, busy loops, large synchronous JSON parses on first load

## CSS

### How to ship CSS

- **One main stylesheet, `assets/theme.css`**, linked in `<head>` of
  `layout/theme.liquid`:
  ```liquid
  {{ 'theme.css' | asset_url | stylesheet_tag }}
  ```
- **Inline critical CSS for the header / above-fold** in `<head>` when
  meaningful for LCP. Don't go overboard — Shopify CDN + gzip is fast.
- **Section-specific CSS** can be inlined in the section file as
  `<style>{% style %}...{% endstyle %}</style>` (the `style` tag is
  Shopify-aware), or extracted to `assets/section-name.css` and linked
  conditionally.

### CSS architecture

- **Use CSS custom properties** for theme tokens (colors, spacing, type
  scale). The settings skill covers how to wire merchant settings to
  custom properties.
- **No CSS-in-JS, no build step, no Tailwind/PostCSS** for Theme Store
  submissions — themes ship raw `.css` files. (You can use these in
  development with a build, but the output must be plain CSS.)
- **Scope styles by section** — class names should include the section
  or component prefix to avoid leakage.

```css
/* assets/section-hero.css */
.hero { display: grid; gap: var(--space-md); }
.hero__heading { font-size: var(--font-h1); }
```

### Don't

- ❌ `@import` in CSS (extra round trips)
- ❌ External font files outside the Shopify CDN (use the `font_picker`
  setting + `font_face` filter)
- ❌ Massive utility CSS (no Bootstrap; no full Tailwind output)

## Fonts

Use the `font_picker` setting type and the `font_face` filter. See the
**`shopify-typography`** skill for the complete pattern: schema settings,
font_modify for variants, font_display: swap, preloading, CSS custom
properties, and the typography performance budget (4–6 font files,
<400KB total).

The perf-critical points to remember here:

- `font_display: 'swap'` on every `@font-face` (avoids FOIT)
- Preload the body font with `crossorigin` (avoids double download)
- Don't preload weights you don't declare
- Stay under 400KB total fonts on mobile

## `<head>` hygiene

`layout/theme.liquid` `<head>` order:

1. `<meta charset>`, `<meta viewport>`
2. `{{ content_for_header }}` — required, includes Shopify's own scripts
3. Theme CSS via `stylesheet_tag`
4. Critical inline `<style>` if any
5. `<link rel="preload">` for the LCP image and hero font (when known)
6. JS modules with `defer`

```liquid
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  {{ content_for_header }}
  {{ 'theme.css' | asset_url | stylesheet_tag }}
  <script src="{{ 'theme.js' | asset_url }}" defer></script>
</head>
```

**`{{ content_for_header }}` is mandatory.** Theme Check errors without
it. It's where Shopify injects analytics, the editor scripts, etc.

## Common perf mistakes (these get flagged in review)

- ❌ Lazy-loading the LCP image
- ❌ Render-blocking external scripts
- ❌ Missing width/height on images (causes CLS)
- ❌ Loading non-Shopify-CDN assets
- ❌ Massive single JS bundle on every page
- ❌ Re-running JS init on `DOMContentLoaded` only (breaks theme editor)
- ❌ No `font-display: swap` (FOIT)
- ❌ Heavy Liquid loops over `collections.all.products`
- ❌ Calling `all_products` inside a template (cache-busting; expensive)
- ❌ Inline base64 images larger than a few KB

## Quick perf audit checklist

- [ ] LCP image: eager, fetchpriority high, preloaded if known statically
- [ ] All other images: lazy, with width/height
- [ ] All scripts: defer or module
- [ ] All assets: Shopify CDN (`asset_url`, `image_url`)
- [ ] CSS: single main file, gzipped, no @import
- [ ] No jQuery, no Bootstrap, no large libs
- [ ] Fonts via `font_face` with `font_display: swap`
- [ ] Lighthouse mobile ≥ 90 on home, product, collection

## References

- Image filters: https://shopify.dev/docs/api/liquid/filters/image_tag
- Theme Check perf checks: https://shopify.dev/docs/storefronts/themes/tools/theme-check/checks
- Section Rendering API: https://shopify.dev/docs/api/section-rendering
