# Rule: placeholders use Shopify's color illustration set

`placeholder_svg_tag` ships two sets. Always use the color (apparel) set; the
outline set looks generic in the editor and on demo stores.

| Context | Placeholder names |
|---|---|
| Product card / gallery | `product-apparel-1` … `product-apparel-4` |
| Collection card / grid | `collection-apparel-1` … `collection-apparel-4` |
| Hero / banner / slideshow | `hero-apparel-1` … `hero-apparel-3` |
| Blog card / article image | `blog-apparel-1` … `blog-apparel-3` |
| Editorial / detail | `detailed-apparel-1` |

Cycle through the variants in loops so a grid doesn't repeat one picture:

```liquid
{%- assign idx = forloop.index0 | modulo: 4 | plus: 1 -%}
{{ 'product-apparel-' | append: idx | placeholder_svg_tag: 'placeholder-svg' }}
```

A block that can't see its loop index can use the last character of
`block.id` or a setting-driven counter; never hard-code `-1` on every item.

**Never use:** `product-1`–`6`, `collection-1`–`6`, `lifestyle-1`–`2`, `image`.

Theme Store note: §14 asks for a "lifestyle image" placeholder in slideshow,
overlaid-text and full-width presets; the `hero-apparel-*` set satisfies it.
