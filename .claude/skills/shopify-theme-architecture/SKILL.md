---
name: shopify-theme-architecture
description: Use when starting work on a Shopify theme, deciding where a file
  belongs, creating new theme files, or answering "where does X go?" Triggers
  on mentions of templates, sections, blocks, snippets, layout, theme.liquid,
  Online Store 2.0, OS 2.0, theme blocks, Horizon, or Dawn. Load this skill
  before any other Shopify skill on a new task — it sets the mental model.
---

# Shopify Theme Architecture

## Use this skill when

- A new file needs to be created and you must decide which directory
- The user asks about theme structure, OS 2.0, or theme blocks
- Reviewing whether existing files are in the right place
- Onboarding a new section of work — read this before writing Liquid

## The architecture version we target

**Latest theme blocks architecture** (Horizon family lineage). This is the
2026 baseline for any greenfield theme. It supersedes plain Online Store 2.0
by adding the top-level `/blocks` directory and theme blocks that can be
shared across sections and nested up to eight levels.

Do NOT generate code for:
- Vintage themes (no `sections/` or pre-OS 2.0)
- Pre-theme-blocks OS 2.0 (no top-level `/blocks/` directory)

If the user's existing code looks Vintage or pre-theme-blocks, flag it and
ask before modernizing — migration is a separate task.

## The required directory structure

```
.
├── assets/        # CSS, JS, images, fonts — flat, no subdirs
├── blocks/        # Theme blocks (reusable across sections)
├── config/        # settings_schema.json, settings_data.json
├── layout/        # theme.liquid (and password.liquid, etc.)
├── locales/       # en.default.json + other locales
├── sections/      # Sections + section groups (JSON)
├── snippets/      # Reusable Liquid fragments (invisible to merchants)
└── templates/     # JSON templates (page = sections + order)
    ├── customers/
    └── metaobject/
```

**Subdirectories outside this list are not supported.** Don't create
`sections/product/header.liquid` — Shopify flattens everything. Use prefixes
in filenames instead: `product-header.liquid`, `product-card.liquid`.

## What goes where — the decision tree

When deciding where a new file belongs, ask in this order:

1. **Is it a whole page type?** (product, collection, cart, page, blog)
   → `templates/<name>.json` — a JSON wrapper listing sections in order.
   Never `.liquid` for templates in new code; JSON only.

2. **Is it a wrapper rendered on every/most pages?** (header, footer,
   `<head>`, global scripts)
   → `layout/theme.liquid` or a section group rendered from it.

3. **Is it a merchant-customizable region of a page?** (hero, featured
   collection, FAQ, image-with-text)
   → `sections/<name>.liquid` with a `{% schema %}` block including
   `presets`. No presets = not addable in the theme editor = wrong for new
   sections.

4. **Is it a small reusable piece a merchant can add anywhere a section
   accepts blocks?** (text, image, button, heading)
   → `blocks/<name>.liquid`. This is a *theme block* — reusable across
   sections, can be nested. Prefer these over section-local blocks for any
   block that could plausibly be used in more than one section.

5. **Is it markup/logic you reuse from code but merchants never see?**
   (product card markup, price formatting, icon SVGs, responsive image
   helper)
   → `snippets/<name>.liquid`. Rendered via `{% render %}`. Merchants never
   see snippets in the editor.

6. **Is it CSS, JS, an image, or a font?**
   → `assets/`. Flat. Reference via `{{ 'file.css' | asset_url }}`.

7. **Is it a translatable string?**
   → `locales/en.default.json` (and corresponding locale files). Reference
   via `{{ 'key' | t }}`. Never hardcode user-facing strings.

## Sections vs. theme blocks vs. snippets — the three confusable things

| Concept | File location | Merchant-visible? | Reusable across | Has schema? | Nestable? |
|---|---|---|---|---|---|
| Section | `sections/` | Yes (add/remove/reorder) | Templates | Yes (`{% schema %}`) | No (sections don't nest) |
| Theme block | `blocks/` | Yes (add/remove/reorder inside a section) | Sections, other blocks | Yes (`{% schema %}`) | Yes, up to 8 levels |
| Snippet | `snippets/` | No (invisible) | Anywhere via `{% render %}` | No | N/A |

Rules:
- A section either uses **theme blocks** (`"blocks": [{"type": "@theme"}]`)
  OR defines its own **section-local blocks** in schema. Not both.
- Theme blocks can't access variables created outside the block and can't
  be passed variables — unlike snippets, which accept arguments via
  `{% render 'name', arg: value %}`.
- Use a theme block when merchants should arrange/customize the thing. Use
  a snippet when only developers should reuse it.

## Limits to remember (and tell the user about when hit)

- Per template: max **25 sections**
- Per template: max **1,250 blocks** across all sections
- Per section group (header/footer): max **25 sections**, each with up to **50 blocks**
- Theme block nesting: max **8 levels**
- Section/block files without `presets` in schema cannot be added via the
  theme editor — they're for static-only inclusion

## JSON templates — the modern way

A page is a JSON file like `templates/product.json`:

```json
{
  "sections": {
    "main": {
      "type": "main-product",
      "settings": {}
    },
    "related": {
      "type": "related-products",
      "settings": {}
    }
  },
  "order": ["main", "related"]
}
```

Never write logic in templates. Templates are wrappers. All logic lives in
sections and blocks.

## Section groups — for header/footer

Header and footer are rendered from `layout/theme.liquid` using section
groups (`{% sections 'header-group' %}`), defined in JSON files in
`sections/`:

```json
// sections/header-group.json
{
  "type": "header",
  "sections": {
    "announcement": { "type": "announcement-bar" },
    "header":       { "type": "header" }
  },
  "order": ["announcement", "header"]
}
```

This lets merchants reorder header/footer sections without editing layout
code.

## Common mistakes (do not make these)

- ❌ Creating subdirectories inside `sections/`, `snippets/`, or `blocks/`
- ❌ Writing `.liquid` page templates instead of JSON
- ❌ Hardcoding user-visible strings instead of using `{{ 'key' | t }}`
- ❌ Putting logic in `templates/*.json`
- ❌ Forgetting `presets` on a section that should be merchant-addable
- ❌ Defining section-local blocks AND opting into theme blocks in the same
  section (pick one)
- ❌ Putting CSS/JS in section files instead of `assets/` (occasional
  inline `<style>` scoped to the section is fine and sometimes preferable
  for above-the-fold sections, but the default is `assets/`)

## Before you finish

After any architectural change, mentally walk through: does the file go in
the right directory? Does the merchant see what they should see in the
editor? Is anything subdirectoried that shouldn't be?

## References

- Shopify docs: https://shopify.dev/docs/storefronts/themes/architecture
- Theme blocks: https://shopify.dev/docs/storefronts/themes/architecture/blocks/theme-blocks
- Reference theme: Horizon (Shopify's current showcase theme; clone it for
  patterns)
