---
name: shopify-theme-settings
description: Use when editing config/settings_schema.json, config/settings_data.json,
  defining global theme settings (colors, layout, social, cart, layout),
  the theme_info metadata block, or wiring merchant settings to CSS custom
  properties. For typography specifically, use shopify-typography. Triggers
  on "settings", "color scheme", "color_scheme", "theme_info", "settings_schema",
  "global settings".
---

# Shopify Theme Settings

## Use this skill when

- Creating or editing `config/settings_schema.json`
- Defining the theme's `theme_info` block (the metadata reviewers see)
- Adding color schemes
- Wiring global typography, spacing, or layout settings
- Mapping merchant settings to CSS custom properties

## Two files, two roles

- **`config/settings_schema.json`** — defines what settings exist
  (structure, types, defaults). Lives in the repo.
- **`config/settings_data.json`** — stores the merchant's chosen values
  and named presets. Usually not edited by hand; the theme editor writes it.

## `theme_info` — always first

The first entry in `settings_schema.json` is `theme_info`, which provides
the metadata shown in the Shopify admin and Theme Store:

```json
[
  {
    "name": "theme_info",
    "theme_name": "My Theme",
    "theme_version": "1.0.0",
    "theme_author": "My Studio",
    "theme_documentation_url": "https://example.com/docs",
    "theme_support_url": "https://example.com/support"
  },
  ...
]
```

`theme_name` should match exactly what you'll submit to the Theme Store.
Names must be 1–2 words and under 30 characters.

## Categories of settings to define

Modern Shopify themes typically organize global settings into these
categories. Each is a top-level entry in the array after `theme_info`,
with a `name` (the category heading) and `settings` array:

1. **Colors / Color schemes**
2. **Typography**
3. **Layout** (max page width, spacing scale)
4. **Buttons** (corner radius, border)
5. **Inputs**
6. **Cards** (product cards, etc.)
7. **Badges**
8. **Media** (image corner radius, shadow)
9. **Animations**
10. **Social media** (links to Instagram, TikTok, etc.)
11. **Search** (predictive search behavior)
12. **Favicon**

Use `t:` locale references for all labels:

```json
{
  "name": "t:settings_schema.typography.name",
  "settings": [
    {
      "type": "header",
      "content": "t:settings_schema.typography.headings.header_body"
    },
    {
      "type": "font_picker",
      "id": "type_body_font",
      "label": "t:settings_schema.typography.settings.type_body_font.label",
      "default": "assistant_n4"
    }
  ]
}
```

## Color schemes — the modern pattern

**Use `color_scheme_group`** for any new theme, not raw `color` settings.
This lets merchants define named schemes (light, dark, accent) once and
apply them per-section.

```json
{
  "type": "color_scheme_group",
  "id": "color_schemes",
  "definition": [
    {
      "type": "color",
      "id": "background",
      "label": "t:settings_schema.colors.background.label",
      "default": "#FFFFFF"
    },
    {
      "type": "color",
      "id": "text",
      "label": "t:settings_schema.colors.text.label",
      "default": "#121212"
    },
    {
      "type": "color",
      "id": "button",
      "label": "t:settings_schema.colors.button.label",
      "default": "#121212"
    },
    {
      "type": "color",
      "id": "button_label",
      "label": "t:settings_schema.colors.button_label.label",
      "default": "#FFFFFF"
    }
  ],
  "role": {
    "text": "text",
    "background": { "solid": "background" },
    "links": "text",
    "icons": "text",
    "primary_button": "button",
    "on_primary_button": "button_label",
    "primary_button_border": "button"
  }
}
```

Then in a section schema, expose a `color_scheme` picker:

```json
{
  "type": "color_scheme",
  "id": "color_scheme",
  "label": "Color scheme",
  "default": "scheme-1"
}
```

In the section's Liquid, apply the scheme as a class:

```liquid
<section class="color-{{ section.settings.color_scheme }}">
  ...
</section>
```

And in CSS, each scheme exposes custom properties:

```css
.color-scheme-1 {
  --color-background: rgb(var(--color-background-rgb));
  --color-foreground: rgb(var(--color-foreground-rgb));
  background-color: var(--color-background);
  color: var(--color-foreground);
}
```

Shopify generates the per-scheme CSS automatically from your
`color_scheme_group` definition.

## Wiring settings to CSS custom properties

Generate a `<style>` block in `layout/theme.liquid` that emits merchant
values as CSS custom properties:

```liquid
{% style %}
  :root {
    --page-width: {{ settings.page_width }}px;
    --spacing-sections: {{ settings.spacing_sections }}px;
    --font-body-scale: {{ settings.body_scale | divided_by: 100.0 }};
    --button-radius: {{ settings.buttons_radius }}px;
    --button-border-width: {{ settings.buttons_border_thickness }}px;
  }
{% endstyle %}
```

Then in `theme.css`:

```css
.button {
  border-radius: var(--button-radius);
  border-width: var(--button-border-width);
}
```

This pattern means **CSS is static (cacheable)**, and only the small
`<style>` block in `<head>` is dynamic. Don't generate the whole stylesheet
from Liquid.

## Required settings for a Theme Store theme

At minimum, expose:

- A way to set the **logo** (`image_picker`)
- **Favicon** (`image_picker`)
- **Body font** and **heading font** (`font_picker`)
- **Color schemes** with at least 3 presets
- **Page width** (`range`)
- **Social media links** (URLs for major platforms)
- **Cart type** (`select`: drawer/page/notification)

Reviewers expect merchants to be able to brand the theme without touching
code.

## Common mistakes

- ❌ Hardcoded labels instead of `t:` references
- ❌ Raw `color` settings instead of `color_scheme_group`
- ❌ Missing `theme_info` block (first entry must be this)
- ❌ Generating all CSS via Liquid (kills cacheability)
- ❌ Settings without sensible `default` values
- ❌ Forgetting `theme_documentation_url` and `theme_support_url`
- ❌ Setting IDs not in snake_case

## Before you finish

- [ ] `theme_info` first, with all metadata filled in
- [ ] At least one `color_scheme_group` defined
- [ ] All labels via `t:` keys, all keys present in
      `locales/en.default.schema.json`
- [ ] Settings emit CSS custom properties in `theme.liquid`
- [ ] Defaults are sensible (theme works out of the box, no merchant
      configuration needed)
- [ ] `shopify theme check` clean

## References

- Settings schema: https://shopify.dev/docs/storefronts/themes/architecture/config/settings-schema
- Input settings: https://shopify.dev/docs/storefronts/themes/architecture/settings/input-settings
- Color schemes: https://shopify.dev/docs/storefronts/themes/architecture/settings/color-schemes
