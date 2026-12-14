---
name: product-card
description: Product card reference for Folio. One snippet (snippets/product-card.liquid) driven by the "Product cards" theme settings: image shape and hover, corner quick add and quick view buttons, the choose options button with its in-card picker, title and price row, rating, low stock note, badges. Load whenever a section renders product cards; never build a card from scratch.
---

# Product card — Folio

Every grid, rail and recommendation renders the same snippet:

```liquid
{% render 'product-card', product: product, sizes: '(min-width: 1100px) 25vw, (min-width: 750px) 33vw, 50vw', eager: forloop.first, index: forloop.index0 %}
```

`product` may be blank in the editor; the card then shows placeholder art
(`product-apparel-1..4`, cycled by `index`). Styles live in `frontend/entrypoints/base.scss`
(structure) and `frontend/styles/components/component-product-card.scss` (surface, buttons, panel),
both loaded on every page by `layout/theme.liquid`.

## What the theme settings control (config/settings_schema.json, "Product cards")

| Group | Settings |
|---|---|
| Media | image shape (`card_image_ratio`), second image on hover, hover zoom |
| Buttons | quick add (one variant, `[quick-add]` with `variant-id`), quick view eye (`[quick-view-open]`), View options bar (`[card-options-toggle]`), show on phones, light or dark style |
| Content | title and price side by side or stacked, vendor, rating (reviews metafield), low stock note and threshold |
| Badges | position, sale text (Sale, percent, amount saved), sold out, New by created date, custom badge from a tag prefix |

A product with options can show both the eye (quick view dialog) and the plus
(in-card options panel); each follows its own setting. A one-variant product gets the bag
button that adds straight to the cart. Sold-out products get a badge only.

## The View options panel

Rendered inside `.product-card__options-anchor` right after the image so it drops
from the image on desktop and becomes a bottom sheet under 750px. Option pills or
swatches (`[card-options-input]` radios), selected label, live price and compare
price, full-width add button. Variants are resolved client-side from the JSON in
`[card-options-variants]`; the handlers live in `frontend/entrypoints/quick-view.js`
("Card options panel"). Swatch colours come from `snippets/swatch-style.liquid`:
admin swatch, then the theme's swatch map, then CSS colour names.

## Rules

- Titles are never truncated (Theme Store). Long titles wrap; the price stays right.
- The title link covers the whole card via `::after`; any other control inside the
  card needs `position: relative; z-index: 2` or higher.
- Control icons inside `.product-card__media` keep their 20px size; only images and
  placeholder SVGs fill the plate (`svg:not(.icon)`).
- Badges, urgency and stock come from real data only.
- Add new per-card options as theme settings, not snippet params, unless a single
  section truly needs a different card.
