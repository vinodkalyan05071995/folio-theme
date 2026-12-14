---
name: shopify-typography
description: Use when defining or editing theme typography — font_picker
  settings, font_face / font_modify / font_url filters, @font-face
  declarations, font CSS custom properties, font preloading, or
  body/heading font wiring. Triggers on "font", "typography", "font_picker",
  "font_face", "font_modify", "Google Fonts", "WOFF", "preload font",
  "@font-face", "font-family", "type scale".
---

# Shopify Typography

## Use this skill when

- Defining `font_picker` settings in `config/settings_schema.json`
- Wiring fonts in `layout/theme.liquid`
- Adding font variants (bold, italic) to support rich-text editors
- Preloading fonts to improve LCP
- Adding a custom (non-library) font
- Reviewing typography for Theme Store compliance

Typography is one of the highest-leverage perf surfaces in a theme. A
single misconfigured font setup can cost 500–800ms of LCP. The pattern
below is the modern Shopify standard.

## The three-layer pattern

Modern Shopify typography is always three coordinated layers:

1. **`font_picker` settings** in the schema — what merchants can choose
2. **`font_face` declarations** in `theme.liquid` — load the font and
   variants
3. **CSS custom properties** — expose the font to the rest of the stylesheet

Don't skip any layer. Each does something the others can't.

## Step 1 — Schema settings

In `config/settings_schema.json`, define body and heading pickers. Two
families is the default for a Theme Store theme — Shopify's typography
panel surfaces exactly these two.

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
    },
    {
      "type": "range",
      "id": "body_scale",
      "label": "t:settings_schema.typography.settings.body_scale.label",
      "min": 100, "max": 130, "step": 5, "unit": "%", "default": 100
    },

    {
      "type": "header",
      "content": "t:settings_schema.typography.headings.header_heading"
    },
    {
      "type": "font_picker",
      "id": "type_header_font",
      "label": "t:settings_schema.typography.settings.type_header_font.label",
      "default": "assistant_n7"
    },
    {
      "type": "range",
      "id": "heading_scale",
      "label": "t:settings_schema.typography.settings.heading_scale.label",
      "min": 100, "max": 150, "step": 5, "unit": "%", "default": 100
    }
  ]
}
```

### The default value naming convention

Shopify's font identifiers follow the pattern `family_name_styleweight`:

- `assistant_n4` → Assistant, normal style (`n`), weight 400
- `assistant_n7` → Assistant, normal style, weight 700 (bold)
- `assistant_i4` → Assistant, italic style (`i`), weight 400
- `system_stack_n4` → system-ui generic, normal, weight 400

Verify identifiers by selecting a font in the theme editor and
inspecting the resulting `settings_data.json` — the picker writes the
exact string.

### Range scale settings

The standard scale is **100–150% in 5% steps, default 100%** — this
matches Shopify's admin typography panel. Body scale typically caps at
130% (too large body text breaks layouts); heading scale at 150%.

## Step 2 — Emit `@font-face` declarations in `layout/theme.liquid`

This goes inside `<head>`, after `{{ content_for_header }}`:

```liquid
{%- liquid
  assign body_font = settings.type_body_font
  assign body_font_bold = body_font | font_modify: 'weight', 'bold' | default: body_font
  assign body_font_italic = body_font | font_modify: 'style', 'italic' | default: body_font
  assign body_font_bold_italic = body_font_bold | font_modify: 'style', 'italic' | default: body_font_bold

  assign heading_font = settings.type_header_font
  assign heading_font_bold = heading_font | font_modify: 'weight', 'bold' | default: heading_font
-%}

{% style %}
  {{ body_font          | font_face: font_display: 'swap' }}
  {{ body_font_bold     | font_face: font_display: 'swap' }}
  {{ body_font_italic   | font_face: font_display: 'swap' }}
  {{ body_font_bold_italic | font_face: font_display: 'swap' }}
  {{ heading_font       | font_face: font_display: 'swap' }}
  {{ heading_font_bold  | font_face: font_display: 'swap' }}

  :root {
    --font-body-family: {{ body_font.family }}, {{ body_font.fallback_families }};
    --font-body-style: {{ body_font.style }};
    --font-body-weight: {{ body_font.weight }};
    --font-body-weight-bold: {{ body_font_bold.weight | default: 700 }};

    --font-heading-family: {{ heading_font.family }}, {{ heading_font.fallback_families }};
    --font-heading-style: {{ heading_font.style }};
    --font-heading-weight: {{ heading_font.weight }};
    --font-heading-weight-bold: {{ heading_font_bold.weight | default: 700 }};

    --font-body-scale: {{ settings.body_scale | divided_by: 100.0 }};
    --font-heading-scale: {{ settings.heading_scale | divided_by: 100.0 }};
  }
{% endstyle %}
```

### Why each filter

- **`font_face`** generates the `@font-face` declaration including
  `font-family`, `font-style`, `font-weight`, and `src: url(...)` to
  Shopify's CDN. For system fonts (`.system?` is true), it outputs
  nothing — safe to use unconditionally.
- **`font_modify: 'weight', 'bold'`** returns the bold variant of the
  same family. Properties: `'weight'` (bold/normal/100-900, or
  `'+200'` relative), `'style'` (italic/normal/oblique).
- **`font_modify` can return `nil`.** Not every font family has every
  variant — a display font might lack a 700 weight, a mono font
  usually has no italic. **Always chain `| default: <fallback>`** or
  the resulting CSS contains literal `nil` and breaks.

### Why bold + italic + bold-italic

Rich text fields (product descriptions, page content) generate `<b>`,
`<i>`, and `<strong><em>` markup. Without declarations for those
variants, the browser fakes them with synthetic bold/italic, which
looks bad and shifts layout. **Declare all four body variants** even if
your theme's static design doesn't use italic — merchants will type
italic text in rich text editors.

### Why `font_display: swap`

Without it: invisible text until the font downloads (FOIT). Lighthouse
penalizes this aggressively because it inflates LCP.

With swap: fallback text renders immediately; the web font swaps in
when ready. Brief layout shift, but text is always visible.

This is the right default. Some themes use `optional` or `block` for
specific use cases (logos that must not flash), but `swap` is the
baseline.

## Step 3 — CSS custom properties in `theme.css`

Reference the variables emitted in step 2:

```css
:root {
  --font-body-size: calc(1rem * var(--font-body-scale, 1));
}

body {
  font-family: var(--font-body-family);
  font-style: var(--font-body-style);
  font-weight: var(--font-body-weight);
  font-size: var(--font-body-size);
}

h1, h2, h3, h4, h5, h6,
.h1, .h2, .h3, .h4, .h5, .h6 {
  font-family: var(--font-heading-family);
  font-style: var(--font-heading-style);
  font-weight: var(--font-heading-weight);
}

h1, .h1 { font-size: calc(2.5rem * var(--font-heading-scale, 1)); }
h2, .h2 { font-size: calc(2rem   * var(--font-heading-scale, 1)); }
h3, .h3 { font-size: calc(1.5rem * var(--font-heading-scale, 1)); }
h4, .h4 { font-size: calc(1.25rem * var(--font-heading-scale, 1)); }

strong, b {
  font-weight: var(--font-body-weight-bold);
}
```

Keep `theme.css` static (no Liquid). Only `<style>` in `theme.liquid` is
dynamic. This boundary is what keeps the stylesheet cacheable.

## Step 4 — Preload the body font for LCP

The body font is almost always used in the LCP element. Preload it in
`<head>` so the browser fetches it in parallel with the stylesheet:

```liquid
{%- unless body_font.system? -%}
  <link
    rel="preload"
    as="font"
    type="font/woff2"
    crossorigin
    href="{{ body_font | font_url }}"
  >
{%- endunless -%}
```

Critical:

- **`crossorigin`** is required even for same-origin font files. Without
  it, the browser downloads the font twice (once for preload, once for
  the actual `@font-face` use).
- **Only preload fonts you declare in `@font-face`.** Preloading a
  weight you don't use is pure bandwidth waste.
- **Only preload the body font** typically. Preloading every weight
  bloats the critical path. Heading bold might be worth preloading if
  the LCP is a heading.
- **`unless body_font.system?`** guards against preloading nonexistent
  URLs for system fonts.

## What to use vs. avoid

| Use | Don't use |
|---|---|
| `font_picker` setting type | Hardcoded `<select>` of fonts |
| `font_face` filter | Manual `@font-face` for library fonts |
| `font_modify: 'weight', 'bold'` | Manual variant URLs |
| `font.fallback_families` | Hand-written fallback stack |
| Shopify CDN via `font_url` | Google Fonts `<link>` |
| `font_display: swap` | No `font-display` (defaults to `auto` = FOIT) |
| `crossorigin` on preload | Bare preload (causes double-download) |
| `<= 2 families, <= 3 weights each` | 4+ families or 5+ weights |

## Performance budget

A reasonable Shopify theme ships **4–6 font files total**:

- Body regular (1)
- Body bold (1)
- Body italic + bold-italic (2) if rich text is used heavily
- Heading regular (1)
- Heading bold (1) if different from heading regular

That's typically **150–300KB of fonts total in WOFF2**. Going over 400KB
of fonts on a Shopify mobile pageload starts showing up in Lighthouse.

## Custom (non-library) fonts

If the merchant supplies a proprietary font that isn't in Shopify's
library, you have two options:

### Option A — Files in `Content > Files` (Shopify admin)

Upload `.woff2` files to admin → Content → Files (NOT to `assets/` —
that can corrupt fonts on upload). Reference with `file_url`:

```liquid
@font-face {
  font-family: 'Brand';
  src: url({{ 'brand-regular.woff2' | file_url }}) format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
```

### Option B — Files in `assets/`

For Theme Store submissions, fonts can ship in `assets/` (uploaded via
CLI / git, not the admin file editor):

```liquid
@font-face {
  font-family: 'Brand';
  src: url({{ 'brand-regular.woff2' | asset_url }}) format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
```

For Theme Store themes, **don't ship proprietary fonts** unless you have
licensing rights to redistribute them. The merchant should provide
their own licensed fonts.

### Adding custom fonts to the picker

You can't add custom fonts to `font_picker`. If a merchant wants to
choose between library fonts AND a custom brand font, use a `select`
setting instead, with a special "brand" option that bypasses the
picker:

```json
{
  "type": "select",
  "id": "type_body_font_choice",
  "label": "Body font",
  "options": [
    { "value": "library",     "label": "Use library font (below)" },
    { "value": "brand_serif", "label": "Brand Serif" },
    { "value": "brand_sans",  "label": "Brand Sans" }
  ],
  "default": "library"
},
{
  "type": "font_picker",
  "id": "type_body_font",
  "label": "Library body font",
  "default": "assistant_n4"
}
```

Then in `theme.liquid`, branch on the choice. This is custom-font
territory and most Theme Store themes don't need it.

## RTL and locale support

For RTL languages, the typography stack should hold up. Common issues:

- **Some fonts don't support Arabic/Hebrew glyphs.** Let
  `fallback_families` cover this — Shopify's defaults include
  appropriate fallbacks per script.
- **Use logical CSS properties** when sizing per-text-direction differs:
  `text-align: start` not `text-align: left`.
- **Some Google/Monotype fonts in Shopify's library have limited
  language coverage.** Test in target locales before shipping.

## Common mistakes

- ❌ `font_modify` chained without `| default:` → CSS contains `nil`
- ❌ Missing `font_display: swap` → FOIT, bad LCP
- ❌ Missing `crossorigin` on preload → double download
- ❌ Preloading a font weight not declared in `@font-face` → wasted
  bandwidth
- ❌ Loading Google Fonts via external `<link>` instead of `font_picker`
- ❌ Hardcoded font family list in a `select` setting (use `font_picker`)
- ❌ Not declaring bold/italic → faux-bold and faux-italic in rich text
- ❌ Generating all CSS in Liquid → kills cacheability
- ❌ Forgetting `body_font.fallback_families` → no fallback during font
  load
- ❌ Shipping > 6 font files / > 400KB of fonts total
- ❌ `font-display: block` or no `font-display` declaration anywhere

## Before you finish

- [ ] `font_picker` for body and heading in `settings_schema.json`
- [ ] Scale ranges (100–130% body, 100–150% heading) defined
- [ ] `font_face` declarations in `theme.liquid` for: body regular,
      body bold, body italic, body bold-italic, heading regular,
      heading bold
- [ ] All `font_modify` results have `| default:` fallbacks
- [ ] All `font_face` declarations use `font_display: 'swap'`
- [ ] CSS custom properties emitted: family, style, weight, scale (×2)
- [ ] Body font preloaded with `crossorigin`
- [ ] System font guard (`unless body_font.system?`) on preload
- [ ] `theme.css` references only the custom properties, no Liquid
- [ ] Total font payload < 400KB on mobile pageload (check Network tab)
- [ ] No external font CDNs (no Google Fonts `<link>`)
- [ ] Tested with rich text content (bold, italic, both)
- [ ] Tested in at least one non-Latin locale if i18n is in scope
- [ ] `validate_theme` clean

## References

- Fonts (architecture): https://shopify.dev/docs/storefronts/themes/architecture/settings/fonts
- `font_picker` setting: https://shopify.dev/docs/storefronts/themes/architecture/settings/input-settings#font_picker
- `font` object: https://shopify.dev/docs/api/liquid/objects/font
- `font_face` filter: https://shopify.dev/docs/api/liquid/filters/font_face
- `font_modify` filter: https://shopify.dev/docs/api/liquid/filters/font_modify
- `font_url` filter: https://shopify.dev/docs/api/liquid/filters/font_url
