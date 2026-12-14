---
name: carousel
description: Carousel and slider authoring for Folio. Native scroll-snap tracks with no library. Covers the three house patterns (scroll-rail for card rows, slide-show for hero slides, product-gallery for media with bar pagination or thumbnails), the attribute hooks their scripts expect, and accessibility rules. Load whenever a section needs a slider, carousel, rail or swipeable list.
---

# Carousels — Folio

No Swiper, no library. Every carousel is a CSS scroll-snap track plus a small
custom element in `assets/`. Pick the pattern first.

| Need | Element | Script | Example |
|---|---|---|---|
| A row of cards that scrolls sideways with prev/next from tablet up | `<scroll-rail>` | `frontend/entrypoints/scroll-rail.js` | featured collection slider, multicolumn rail |
| Fixed-width cards that snap one at a time with prev/next, bar pagination, drag and arrow keys | `<snap-carousel>` | `frontend/entrypoints/snap-carousel.js` | `sections/scrolling-gallery.liquid` |
| Full-width slides with autoplay and pagination | `<slide-show>` | `frontend/entrypoints/slideshow.js` | `sections/slideshow.liquid` + `blocks/_slide.liquid` |
| Product media with arrows, bars or thumbnails | `<product-gallery>` | `frontend/entrypoints/product-info.js` | `snippets/product-gallery.liquid` |

## Scroll rail

```liquid
{% render 'vite-tag' with 'scroll-rail.js' %}
<scroll-rail class="rail">
  <div class="rail__track" rail-track role="list">
    {%- for product in collection.products -%}
      <div class="rail__item" rail-item role="listitem">…</div>
    {%- endfor -%}
  </div>
  <button type="button" class="icon-button" rail-prev aria-label="{{ 'accessibility.previous' | t }}">{% render 'icon', name: 'arrow-left' %}</button>
  <button type="button" class="icon-button" rail-next aria-label="{{ 'accessibility.next' | t }}">{% render 'icon', name: 'arrow-right' %}</button>
</scroll-rail>
```

CSS for the track: `display: grid; grid-auto-flow: column; grid-auto-columns: <width>;
overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none;` and
`scroll-snap-align: start` on items. The script steps by one item width plus the
column gap, disables the buttons at the ends (`aria-disabled`), wires `dragToScroll`
from theme.js so mouse users can drag the track, honours RTL and reduced motion,
and scrolls a block into view on `shopify:block:select`.

## Snap carousel

Same track CSS as the rail, plus `scrollbar-width: none`, `scroll-snap-stop: always`
on items and `padding-inline-end: calc(100% - <width>)` on the track so the last
card can snap to the lead position. Hooks: `carousel-track`, `carousel-item`,
`carousel-prev`, `carousel-next`, `carousel-dot="<index>"`. The script keeps
`aria-current` on the dot for the lead card, disables the arrows at the ends
(`aria-disabled`), wires `dragToScroll`, moves one card on ArrowLeft/ArrowRight when
the track has focus, and scrolls a block into place on `shopify:block:select`. Wrap the track and dots in
a `role="region"` with `aria-roledescription`; give each item
`aria-roledescription="slide"` and `aria-label="Slide n of m"`.

## Slideshow

Slides are theme blocks rendered with `{% content_for 'blocks' %}`. Shopify wraps
each block in `div.shopify-block`, so the track sets
`.slideshow__track > .shopify-block { display: contents; }` to keep the slide as
the snap column. Controls: bar pagination straight on the image (`[slide-dot]`,
paper bars, the active one wider and solid, progress fill while
`slide-show[playing]`), round arrow buttons (`[slide-prev]`, `[slide-next]`, shown
from tablet up) and an optional `[play-toggle]`. The region has
`aria-roledescription` and a merchant-set label; each slide has
`aria-roledescription="slide"` and `aria-label="Slide n of m"`; off-screen slides
get `aria-hidden`.

## Product gallery

Render through the snippet; do not rebuild it:

```liquid
{% render 'product-gallery', product: product, section_id: section.id, layout: 'carousel', thumbs: true, hide_counter: true, eager: true, sizes_full: '…', sizes_half: '…' %}
```

`layout` is `spread` (bento), `stacked` or `carousel`; mobile is always a carousel.
Arrows float over the media edges (`[gallery-prev]`, `[gallery-next]`) from tablet
up; on phones swipe does the job. Pagination is bars (`[gallery-dot]`) or
thumbnails (`thumbs: true`). The index is derived from the scroll position, so it
is correct on first paint; arrow keys move slides when the track has focus.

## Rules

- Attributes, not classes, for every JS hook (`rail-track`, `slide-dot`,
  `gallery-item`), per `.claude/rules/js-query-selectors.md`.
- `scroll-snap-stop: always` on hero slides so a swipe moves one slide.
- Prev/next arrows are hidden below 750px, where swipe does the job; bars or
  thumbnails stay visible at every width. Every track gets `dragToScroll` for mouse
  users; the `[dragging]` rule in base.scss turns snapping off while the pointer is down.
- Respect `prefersReducedMotion()` from theme.js: scroll with `behavior: 'auto'`.
- Never autoplay faster than the "Change slides every" setting (5 to 10 s) and
  always give a pause control.
