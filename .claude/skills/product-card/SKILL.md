---
name: product-card
description: Product card reference for Folio. One snippet (snippets/product-card.liquid) driven by the "Product cards" theme settings: image ratio and fit, image badge, the add to cart and quick view icon stack with tooltips, untruncated title, feature chips, price row with one price badge, colour swatches. Load whenever a section renders product cards; never build a card from scratch.
---

# Product card — Folio

Every grid, rail and recommendation renders the same snippet:

```liquid
{% render 'product-card', product: product, sizes: '(min-width: 1100px) 25vw, (min-width: 750px) 33vw, 50vw', eager: forloop.first, index: forloop.index0 %}
```

`product` may be blank in the editor; the card then shows placeholder art
(`product-apparel-1..4`, cycled by `index`). Styles live in `frontend/entrypoints/base.scss`
(structure: plate, images, title) and `frontend/styles/components/component-product-card.scss`
(badge, icon stack, text area, swatches, quick view dialog), both loaded on every page.
Behaviour (quick add, swatches) lives in `frontend/entrypoints/quick-view.js`, loaded with
the quick view dialog when quick add, quick view or swatches are on (`layout/theme.liquid`).

## Anatomy

Image plate (flat `--color-surface`, `--card-radius`) with the image badge top left and the
icon stack bottom right: add to cart (+) over quick view (eye). Then the text area, in fixed
order: title → feature chips → price row → swatches. Spacing is per child
(`margin-top` 12 / 16 / 12 after the title), never one uniform gap.

## Settings (config/settings_schema.json, "Product cards")

| Group | Settings |
|---|---|
| Media | `card_image_ratio`, `card_image_fit` (contain / cover), `card_show_second_image`, `card_hover_zoom` |
| Buttons | `card_quick_view`, `card_quick_add` |
| Content | `card_info_layout` (stacked / side by side), `card_show_vendor`, `card_show_features` + `card_max_features`, `card_show_compare_price`, `card_show_rating`, `card_show_stock` + threshold |
| Badges | `card_show_image_badge`, `card_badge_tag_prefix`, `card_show_sale_badge` + `card_sale_badge_format`, `card_show_sold_out_badge`, `card_show_new_badge` + `card_new_badge_days` |
| Swatches | `card_show_swatches`, `card_max_swatches` |

## Data sources

- Image badge: `product.metafields.custom.image_badge` (single line text), else a tag with
  the prefix (`badge:Limited`). Top left only.
- Price badge (`snippets/product-card-price.liquid`): at most one. Sold out (neutral) →
  sale (Sale, `-21%` or amount) → New (published within N days, or tag `new`). With a
  "From" range the badge follows the cheapest variant, like the price.
- Feature chips: `product.metafields.custom.features`, a list of metaobjects with `label`
  and `icon` (an `icon-benefit` name or an image file). Unknown icon names render no icon.
- Swatches: the option named in `settings.swatch_option_names` or carrying admin swatches.
  Colours from `snippets/swatch-style.liquid`, then the variant image. Hidden for one colour.

## Behaviour and hooks

- `[card-options-toggle]` (sliders icon, third in the stack, `card_variant_options`) shows on
  available products with options and opens the in-card `[card-options]` popup: option pills
  or swatches, live price, its own add button. It drops under the image from 750px and is a
  bottom sheet on phones. Variants resolve from `[card-options-variants]` JSON.
- `[quick-add]` always carries `variant-id` (the selected or first available variant; a
  swatch click swaps in that colour's variant) and adds straight to the cart. It never
  opens quick view; the eye does that. Busy: `aria-busy` + `aria-disabled` and
  a spinner; success: `[added]` shows a check for 1.5s; sold-out colour: `hidden`.
  Errors go to the `aria-describedby` region.
- `[card-swatches]` is a radiogroup of `[card-swatch]` radios with a roving tab stop and
  arrow / Home / End keys. A click swaps the image, the `[card-price]` row and the add
  target from the `[card-swatch-data]` JSON. Phones show 3 swatches, wider screens the
  setting's max, each followed by a "+N" link to the product.
- JS finds the card by `[product-card]`, never by class.

## Rules

- Titles are never truncated (Theme Store). Long titles wrap.
- The title link covers the whole card via `::after`; the icon stack and swatch row sit
  above it with `position: relative; z-index: 2`.
- White controls over images use `--color-control` / `--color-control-icon` with a
  hairline ring, never a soft drop shadow.
- Badges, urgency and stock come from real data only.
- Add new per-card options as theme settings, not snippet params, unless a single
  section truly needs a different card.
