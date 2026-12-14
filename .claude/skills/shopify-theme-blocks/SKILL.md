---
name: shopify-theme-blocks
description: Use when creating, editing, or reviewing theme blocks — files in
  the blocks/ directory. Triggers on "theme block", "block", "nested blocks",
  "block schema", "block targeting", "static blocks", "@theme", or any block
  file edit. Load shopify-theme-architecture first if not already loaded.
---

# Shopify Theme Blocks

## Use this skill when

- Creating a new file in `blocks/`
- Editing a theme block's `{% schema %}`
- Designing block nesting / hierarchy
- Restricting which blocks can be nested where (targeting)
- Deciding whether a piece of UI should be a block or a snippet

## What theme blocks are (and why they're not section-local blocks)

Theme blocks live in `/blocks` and are **reusable across sections and
nestable up to 8 levels deep**. This is the modern way to build composable
UI in a theme; section-local blocks are the older pattern.

Why prefer theme blocks:
- One file, many sections — DRY
- Nestable — a `group` block can contain `text`, `button`, `image` blocks
- Merchants can build novel layouts you didn't anticipate

Critical limitation:
- **Theme blocks cannot access variables created outside the block.**
- **Theme blocks cannot be passed variables** the way `{% render %}` snippets can.
- If you need parameterized reuse, use a snippet. If you need
  merchant-customizable reuse, use a theme block.

## Anatomy of a theme block

```liquid
{% comment %} blocks/text.liquid {% endcomment %}

<div class="block-text" {{ block.shopify_attributes }}>
  {% case block.settings.heading_level %}
    {% when 'h1' %}<h1 class="block-text__heading">{{ block.settings.text | escape }}</h1>
    {% when 'h2' %}<h2 class="block-text__heading">{{ block.settings.text | escape }}</h2>
    {% else %}<p class="block-text__body">{{ block.settings.text | escape }}</p>
  {% endcase %}
</div>

{% schema %}
{
  "name": "t:blocks.text.name",
  "settings": [
    {
      "type": "text",
      "id": "text",
      "label": "t:blocks.text.settings.text.label",
      "default": "Text"
    },
    {
      "type": "select",
      "id": "heading_level",
      "label": "t:blocks.text.settings.heading_level.label",
      "options": [
        { "value": "p",  "label": "Paragraph" },
        { "value": "h2", "label": "Heading 2" },
        { "value": "h3", "label": "Heading 3" }
      ],
      "default": "p"
    }
  ],
  "presets": [
    { "name": "t:blocks.text.presets.text" }
  ]
}
{% endschema %}
```

### Required attributes

- **`{{ block.shopify_attributes }}`** on the root element of every theme
  block. This injects data attributes the theme editor uses to select and
  re-render the block. Forgetting this breaks editor selection.
- **`presets`** — without at least one preset, merchants can't add the
  block via the editor.

## Nesting blocks (the powerful part)

A theme block can accept other blocks as children via `blocks` in its
schema:

```liquid
{% comment %} blocks/group.liquid {% endcomment %}

<div class="block-group" {{ block.shopify_attributes }}>
  {% content_for 'blocks' %}
</div>

{% schema %}
{
  "name": "t:blocks.group.name",
  "settings": [
    {
      "type": "select",
      "id": "layout",
      "label": "Layout",
      "options": [
        { "value": "row",    "label": "Row" },
        { "value": "column", "label": "Column" }
      ],
      "default": "column"
    }
  ],
  "blocks": [
    { "type": "@theme" }
  ],
  "presets": [
    {
      "name": "t:blocks.group.presets.column",
      "settings": { "layout": "column" },
      "blocks": [
        { "type": "text" },
        { "type": "text" }
      ]
    }
  ]
}
{% endschema %}
```

**`{% content_for 'blocks' %}`** is how nested blocks render. It outputs
all child blocks in the order the merchant arranged them. Don't loop
manually — use `content_for`.

## Targeting — restricting where blocks can be added

In a parent block or section that accepts `@theme`, you can restrict
which blocks merchants can add:

```json
"blocks": [
  { "type": "text" },
  { "type": "image" },
  { "type": "button" }
]
```

Or accept all theme blocks except a few. Use this to keep merchants from
nesting things that wouldn't make sense (e.g. a slideshow inside a button).

## Static blocks — when layout must be enforced

A static block is hardcoded into a parent's markup and can't be removed
by merchants (only hidden):

```liquid
{% content_for 'block', type: 'text', id: 'static-headline' %}
```

Use for required structural elements (a slideshow always needs at least
one slide; a product card always needs the title). Static blocks can have
their settings edited, just not removed.

## Block vs. snippet — the decision

Use a **theme block** when:
- Merchants should be able to add/remove/reorder this thing
- It needs its own settings in the editor
- It should be reusable across multiple sections

Use a **snippet** when:
- Only developers reuse it
- It needs parameters (`{% render 'price', product: product %}`)
- It's markup glue (icon SVGs, helpers, formatters)
- It accesses variables from the calling scope

Common confusion: a "product card" is often both — a *snippet* for the
markup (reused by collection grids, related products, search results)
that's *also* available as a theme block (for merchants to drop into
sections). The block file is thin; it just `{% render %}`s the snippet
with arguments derived from settings.

## Common mistakes

- ❌ Missing `{{ block.shopify_attributes }}` on the root element
- ❌ Missing `presets` (block becomes unreachable in the editor)
- ❌ Trying to pass variables to a block (you can't — use a snippet)
- ❌ Looping `block.blocks` instead of using `{% content_for 'blocks' %}`
- ❌ Defining a theme block when a snippet would do (over-engineering)
- ❌ Defining a snippet when merchants need to customize it (under-engineering)
- ❌ Hardcoded strings instead of `t:` references
- ❌ Nesting deeper than 8 levels (Shopify enforces the limit)
- ❌ Not adding `@app` to `blocks` lists where appropriate

## Before you finish

- [ ] `{{ block.shopify_attributes }}` on the root element
- [ ] Presets defined (with sensible defaults)
- [ ] All strings localized
- [ ] If accepting children: uses `{% content_for 'blocks' %}`, not a loop
- [ ] Tested nesting depth and combinations in the editor
- [ ] Ran `shopify theme check`

## References

- Theme blocks: https://shopify.dev/docs/storefronts/themes/architecture/blocks/theme-blocks
- Block schema: https://shopify.dev/docs/storefronts/themes/architecture/blocks/block-schema
- Targeting: https://shopify.dev/docs/storefronts/themes/architecture/blocks/targeting
- Static blocks: https://shopify.dev/docs/storefronts/themes/architecture/blocks/static-blocks
