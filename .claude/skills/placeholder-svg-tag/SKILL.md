---
name: placeholder-svg-tag
description: Placeholder art in Folio. Always the colour apparel set from placeholder_svg_tag, cycled so grids do not repeat one picture, and the if/else image pattern that shows art when a setting is blank. Load when a section, block or snippet renders an image that may be empty in the editor.
---

# Placeholders — Folio

Rule file: `.claude/rules/placeholder-svg-color-set.md`. Only the colour set:

| Context | Names |
|---|---|
| Product card, gallery | `product-apparel-1` … `product-apparel-4` |
| Collection card | `collection-apparel-1` … `collection-apparel-4` |
| Hero, banner, slide | `hero-apparel-1` … `hero-apparel-3` |
| Blog card | `blog-apparel-1` … `blog-apparel-3` |
| Editorial detail | `detailed-apparel-1` |

Never `product-1`, `collection-1`, `lifestyle-1` or `image`.

## Pattern

The image snippet already falls back for you:

```liquid
{% render 'image', image: block.settings.image, sizes: '100vw', placeholder: 'hero-apparel-2' %}
```

When rendering an image directly, branch:

```liquid
{%- if image -%}
  {{ image | image_url: width: 1100 | image_tag: widths: '550, 1100', sizes: sizes, loading: 'lazy' }}
{%- else -%}
  {%- assign idx = forloop.index0 | modulo: 4 | plus: 1 -%}
  {{ 'product-apparel-' | append: idx | placeholder_svg_tag: 'placeholder-svg' }}
{%- endif -%}
```

A block that cannot see its loop index uses the last character of `block.id`:
`block.id | slice: -1 | plus: 0 | modulo: 4 | plus: 1`.

Give the placeholder the `placeholder-svg` class so it fills its plate
(`width: 100%; height: 100%; object-fit: cover`) like a real image.
