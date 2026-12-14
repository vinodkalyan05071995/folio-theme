---
name: image-optimization
description: How this theme renders images for LCP and CLS: the `image` snippet, loading/fetchpriority from section.index and grid position, writing an accurate `sizes`, the standard `widths` sets, <picture> for mobile crops, preload for the hero, aspect-ratio settings, placeholders. Load whenever a section, block or snippet outputs an image, or when Lighthouse flags image sizing, LCP or CLS.
---

# Image optimization

Images are the LCP element on almost every storefront page. Shopify's
`image_url | image_tag` chain already does the mechanical part: `srcset`,
`width`/`height` (no CLS), focal-point `object-position`, WebP/AVIF, cache
versioning. This skill is about the decisions the filters cannot make for you.
Synthesised from Shopify's performance docs (2026-12) and the patterns proven
in Sublime, Flawless and Horizon.

## 1. Always go through `snippets/image.liquid`

```liquid
{% render 'image',
  image: block.settings.image,
  image_mobile: block.settings.image_mobile,
  preset: 'hero',
  sizes: '100vw',
  loading: loading,
  fetchpriority: fetchpriority,
  preload: preload,
  placeholder: 'hero-apparel-1'
%}
```

Never write `<img src="…">`, build CDN URLs with `replace`, or use a CSS
`background-image` for content (the preload scanner cannot see it, and it
cannot be the LCP). Exceptions: inline SVG icons.

## 2. Priority: derive it, never hard-code it

A merchant can place a section anywhere, so `loading`/`fetchpriority` come from
position. Compute once in the section's `{% liquid %}` block and pass down.

**Section-level image (hero, banner, image-with-text):**

```liquid
assign loading = 'eager'
assign fetchpriority = 'auto'
assign preload = false
if section.index == 1
  assign fetchpriority = 'high'
  assign preload = true
elsif section.index > 2
  assign loading = 'lazy'
endif
```

| `section.index` | loading | fetchpriority | preload | why |
|---|---|---|---|---|
| 1 | eager | high | true | The LCP candidate. `preload: true` sends an HTTP 103 Early Hint. |
| 2 | eager | auto | false | Near the fold; load, don't compete with the LCP. |
| > 2 | lazy | auto | false | Below the fold. |

Inside a slider only the **first slide** of the first section gets this; every
other slide is lazy (the slideshow section is the reference).

**Product / collection / article grids:** priority is per cell, not per section.

```liquid
assign card_loading = 'lazy'
assign card_priority = 'auto'
if cell <= grid_cols
  assign card_loading = 'eager'
endif
if cell <= 2 and section.index <= 2
  assign card_priority = 'high'
endif
```

First desktop row eager; first two cells (the mobile first row) high when the
grid is near the top. Everything else lazy.

**Never lazy-load the LCP image, and never animate it.** No fade-in, no blur-up
layer, no opacity transition on the `section.index == 1` image: Chrome's LCP
timer waits for the animation. Blur-up (Sublime's `image-blur` pattern) is fine
below the fold if a design wants it; bring the 40-line `image-loading.js` over
when a section needs it, and keep it off the hero.

## 3. `sizes` must match the rendered width

An inaccurate `sizes` quietly downloads the wrong file; Sublime measured 40%
extra image bytes from a plain `50vw` on a 2-up mobile grid.

- **Subtract fixed chrome.** Two columns with 16px gutter and 16px page margin
  is `calc(50vw - 24px)`, not `50vw`.
- **Cap at the page width.** Containers stop at `settings.max_page_width`;
  above it a `vw` share over-requests. `var()` is not allowed in `sizes`, so
  read the setting in Liquid and emit a px breakpoint:

```liquid
assign page_w = settings.max_page_width | remove: 'px' | plus: 0
assign card_px = page_w | divided_by: grid_cols
assign card_share = 100 | divided_by: grid_cols
assign card_sizes = '(min-width: ' | append: page_w | append: 'px) ' | append: card_px | append: 'px, (min-width: 750px) ' | append: card_share | append: 'vw, calc(50vw - 24px)'
```

- **Lazy images get `auto,` first.** The snippet prepends `auto, ` when
  `loading` is lazy so the browser uses the real rendered width (Horizon's
  pattern). Do not add it yourself.
- The host that knows the column layout computes `sizes` and passes it down;
  a card snippet never guesses.
- Check with the Responsive Image Linter Chrome extension or the Performance
  panel's "Image sizes are too large" insight.

## 4. `widths`: four to six steps

More candidates hurt caching and buy nothing. Use the snippet presets:

| preset | widths | for |
|---|---|---|
| `hero` | 750, 1100, 1500, 2000, 2400 | full-width media |
| `card` (default) | 300, 450, 600, 900, 1200 | grid cards, image-with-text columns |
| `thumb` | 80, 120, 160, 240 | thumbnails, cart lines |
| `icon` | 32, 64, 96 | logos, payment icons, badges |

`image_tag` drops any width larger than the source image, so small uploads
never upscale. Pass `widths` explicitly only when the layout truly differs.

## 5. Mobile crop → `<picture>`

When a section has a separate mobile image, pass `image_mobile`; the snippet
renders `<source media="(max-width: 749px)">` so only one file downloads.
Never toggle two `<img>`s with CSS: both download.

## 6. Aspect ratio setting

Offer **Adapt to image / Portrait / Landscape / Square**, map to a CSS
variable, and let the snippet's wrapper carry it:

```liquid
case section.settings.image_ratio
  when 'portrait'
    assign ratio = '2 / 3'
  when 'landscape'
    assign ratio = '3 / 2'
  when 'square'
    assign ratio = '1 / 1'
  else
    assign ratio = image.aspect_ratio
endcase
{% render 'image', image: image, ratio: ratio, … %}
```

`image_tag`'s `width`/`height` reserve space when the ratio is adaptive; the
`--image-ratio` wrapper reserves it when the ratio is fixed. Either way no CLS.

## 7. Placeholders and alt

- No image → the colour placeholder set, cycled (`placeholder-svg-color-set.md`).
- `alt` comes from the image's own alt; pass `alt: ''` for decorative images
  (a background behind text, a duplicate of adjacent text). Never omit it.

## 8. Checklist for review

- [ ] Every image goes through `render 'image'` (or `image_url | image_tag` with the same attributes)
- [ ] `loading`/`fetchpriority` derived from `section.index` or grid cell, not hard-coded
- [ ] `section.index == 1` image: eager, high, preload, no animation or overlay transition
- [ ] `sizes` subtracts gutters and caps at `max_page_width`; lazy images carry `auto,`
- [ ] 4–6 `widths`; no upscaling
- [ ] Mobile crop via `<picture>`, not CSS toggling
- [ ] `alt` present; placeholders from the colour set
- [ ] Lighthouse on the page: no "Properly size images" or "Largest Contentful Paint image was lazily loaded" findings
