---
name: shopify-section-authoring
description: Use when creating, editing, or reviewing Shopify theme sections —
  any file in sections/, anything involving the {% schema %} tag, section
  settings, section-local blocks, presets, enabled_on/disabled_on, max_blocks,
  or "make this customizable in the theme editor." Load
  shopify-theme-architecture first if not already loaded.
---

# Shopify Section Authoring

## Use this skill when

- Creating a new file in `sections/`
- Editing a section's `{% schema %}` block
- Adding settings, blocks, or presets to a section
- Restricting where a section can be used (`enabled_on`, `disabled_on`)
- Reviewing a section for Theme Store compliance

## The anatomy of a section

A section file has three parts in this order:

1. **Liquid + HTML** — the actual markup, reading from `section.settings`
   and looping `section.blocks`
2. **CSS** — either an inline `<style>` block scoped via `section.id`, or
   a stylesheet linked from `assets/`
3. **`{% schema %}`** — JSON config defining settings, blocks, presets

```liquid
<section class="hero hero--{{ section.id }}" style="--hero-pad: {{ section.settings.padding }}px;">
  <h2>{{ section.settings.heading | escape }}</h2>
  {%- for block in section.blocks -%}
    {% render block %}
  {%- endfor -%}
</section>

{% schema %}
{
  "name": "t:sections.hero.name",
  "tag": "section",
  "class": "section-hero",
  "settings": [
    {
      "type": "text",
      "id": "heading",
      "label": "t:sections.hero.settings.heading.label",
      "default": "Welcome"
    },
    {
      "type": "range",
      "id": "padding",
      "label": "t:sections.hero.settings.padding.label",
      "min": 0,
      "max": 120,
      "step": 4,
      "unit": "px",
      "default": 40
    }
  ],
  "blocks": [{ "type": "@theme" }],
  "presets": [
    {
      "name": "t:sections.hero.presets.name",
      "settings": { "heading": "Welcome" }
    }
  ],
  "enabled_on": {
    "templates": ["index", "page"]
  }
}
{% endschema %}
```

## Schema rules that matter

**Required at minimum:** `name`, `settings` (can be `[]`), and `presets` if
merchants should add it via the editor.

**Setting IDs:**
- Use `snake_case`, always.
- Must be unique within the section's settings array.
- Used in markup as `section.settings.<id>`.

**Localize every user-visible string** using `t:` references that resolve
from `locales/en.default.schema.json`:
```json
"name": "t:sections.hero.name"
```
Never hardcode `"name": "Hero"`.

**Block acceptance — pick one, never both:**
- Theme blocks: `"blocks": [{ "type": "@theme" }]` accepts all theme blocks
- Restricted theme blocks: `"blocks": [{ "type": "text" }, { "type": "image" }]`
  to allow only specific theme blocks
- Section-local blocks: define them inline with their own settings
  (avoid for new code; theme blocks are the modern pattern)
- App blocks: include `"blocks": [{ "type": "@app" }]` to allow merchant
  apps to inject content (required for many Theme Store features)

A typical modern section accepts theme blocks AND app blocks:
```json
"blocks": [
  { "type": "@theme" },
  { "type": "@app" }
]
```

**Presets are how sections appear in the "Add section" picker.**
Without presets, the section can only be statically rendered. Every
merchant-addable section needs at least one preset. The first preset's
name is what shows in the picker.

**`enabled_on` / `disabled_on`** restrict where a section can be added.
Common values:
- `templates`: `["index", "product", "collection", "page", "blog", "article", "cart", "search", "404", "list-collections"]`
- `groups`: `["header", "footer", "aside", "custom.*"]`

Default is: available everywhere.

## Setting types — the ones you actually use

| Type | Use for |
|---|---|
| `text` | Single-line text |
| `textarea` | Multi-line text |
| `richtext` | Formatted text (output with `{{ value }}`, already safe) |
| `inline_richtext` | Inline formatting only |
| `number` | Integer/float |
| `range` | Bounded number with a slider (always specify `min`, `max`, `step`, `unit`) |
| `checkbox` | Boolean |
| `select` | Dropdown with `options: [{value, label}]` |
| `radio` | Same as select but radio UI |
| `image_picker` | Image (output via `image_url` filter) |
| `video` | Hosted video (returns a `video` object) |
| `video_url` | YouTube/Vimeo URL |
| `url` | Internal or external link |
| `link_list` | Menu (returns a `linklists` entry) |
| `collection`, `product`, `blog`, `page`, `article` | Resource picker |
| `collection_list`, `product_list` | Multiple resources |
| `font_picker` | Font (output via `{{ font.family }}` etc.) |
| `color`, `color_background`, `color_scheme` | Color (prefer `color_scheme` — see settings skill) |
| `header` | Visual divider in the editor (no value) |
| `paragraph` | Explanatory text in the editor (no value) |

## Static vs. dynamic section rendering

**Dynamic** (the default for merchant-addable sections):
```json
// templates/index.json
{
  "sections": {
    "hero": { "type": "hero" }
  },
  "order": ["hero"]
}
```

**Static** — when a section appears in a fixed location (e.g. a product
template that always has the main product info first):
```liquid
{% section 'main-product' %}
```

Static sections can have settings (and merchants edit them in context),
but can't be removed by merchants. Use this only when the section is
structurally required.

## Writing sections that survive the theme editor

The theme editor re-renders sections via the Section Rendering API when
merchants make changes. JavaScript that ran on initial page load WON'T
re-run. Two consequences:

1. **Initialize section JS via `shopify:section:load` events**, not just
   `DOMContentLoaded`:

   ```js
   document.addEventListener('shopify:section:load', (event) => {
     const section = event.target;
     // initialize anything that needs to bind to this section's DOM
   });
   ```

2. **When a merchant selects a section/block, it must be visible.** For
   slideshows, scroll to the slide. For modals, open them. Use
   `shopify:section:select` and `shopify:block:select` events.

## Common mistakes (these get sections rejected or broken)

- ❌ Hardcoded strings instead of `t:` references in schema
- ❌ Missing `presets` on a merchant-addable section
- ❌ `id` values that aren't snake_case
- ❌ Defining section-local blocks while also accepting `@theme` blocks
- ❌ Heavy logic in the section file — extract to snippets
- ❌ JS that doesn't re-run on `shopify:section:load`
- ❌ Forgetting `escape` on user-controlled text settings (XSS surface)
- ❌ Forgetting `| t` on user-visible strings in the Liquid (not just
  schema)
- ❌ Sections with no `@app` block support when they reasonably should
  have it (reviews, upsells)

## Before you finish

- [ ] Every user-visible string in markup uses `| t`
- [ ] Every schema string uses `t:` references
- [ ] `presets` block defined (unless intentionally static-only)
- [ ] Settings have sensible defaults
- [ ] `enabled_on` set if the section is template-specific
- [ ] Tested by adding/removing/duplicating in the theme editor (mentally
  or actually)
- [ ] Ran `shopify theme check` and resolved offenses

## References

- Sections: https://shopify.dev/docs/storefronts/themes/architecture/sections
- Section schema: https://shopify.dev/docs/storefronts/themes/architecture/sections/section-schema
- Section Rendering API: https://shopify.dev/docs/api/section-rendering
