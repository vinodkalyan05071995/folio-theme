---
name: shopify-accessibility-i18n
description: Use when working on accessibility (ARIA, keyboard, focus, contrast,
  screen reader), or internationalization (locale files, translation keys,
  RTL, multi-currency). Triggers on "a11y", "accessibility", "ARIA",
  "keyboard", "focus", "translation", "locale", "t filter", "i18n", "RTL".
  Theme Store enforces WCAG 2.1 AA — load this skill before submission.
---

# Shopify Accessibility & Internationalization

## Use this skill when

- Adding interactive UI (modals, drawers, dropdowns, tabs, slideshows)
- Reviewing components for keyboard / screen reader support
- Editing or creating locale files
- Adding new user-visible strings
- Preparing for Theme Store submission (WCAG AA is required)

## Accessibility — the rules that matter

### Keyboard

- **Every interactive element is reachable by Tab.** No mouse-only
  controls. Use `<button>`, `<a href>`, `<input>` — not styled `<div>`s.
- **Tab order matches visual order.** Don't use `tabindex` greater than 0.
  Use `tabindex="-1"` to remove from order, `tabindex="0"` to add a
  non-natively focusable element.
- **Visible focus indicators.** Don't `outline: none` without replacing
  with a clear focus style. Use `:focus-visible` to show focus only on
  keyboard nav:
  ```css
  .button:focus-visible {
    outline: 2px solid var(--color-foreground);
    outline-offset: 2px;
  }
  ```
- **Escape closes modals and drawers.** Always.
- **Focus traps in modals** — Tab cycles within the modal until closed.
- **Focus restoration** — when a modal closes, focus returns to the
  trigger.

### Semantics

- **Use semantic HTML.** `<nav>`, `<main>`, `<header>`, `<footer>`,
  `<section>`, `<article>`. The theme should pass an HTML5 outline.
- **One `<h1>` per page.** Product pages: product title. Collection pages:
  collection title. Index: site name or hero heading.
- **Heading hierarchy doesn't skip.** Don't go h2 → h4.
- **`<button>` for actions, `<a>` for navigation.** A "Add to cart"
  button is a `<button>`, not an `<a>`.
- **Form inputs have labels.** Either visible `<label for>` or
  `aria-label`. Placeholders are not labels.

### ARIA — when (and when not) to use it

The first rule of ARIA: don't use ARIA. Use native HTML. ARIA is for when
semantics aren't available.

Use ARIA for:
- `aria-current="page"` on the active nav link
- `aria-expanded` on dropdown / accordion triggers
- `aria-controls` linking a trigger to the controlled region
- `aria-label` / `aria-labelledby` when text isn't visible
- `aria-live` regions for dynamic updates (cart count, search results)
- `role="dialog"` + `aria-modal="true"` on modals
- `aria-hidden="true"` on decorative icons

Don't use ARIA when semantic HTML already handles it (don't put
`role="button"` on a `<button>`).

### Images and media

- **Every `<img>` has `alt`.** `alt=""` for decorative; meaningful text
  otherwise. Use `product.featured_image.alt | escape`.
- **Decorative SVG icons:** `aria-hidden="true"` and `focusable="false"`.
- **Videos: captions for any spoken content.** YouTube/Vimeo embeds
  inherit captions; for hosted video, include `<track kind="captions">`.

### Color and contrast

- **WCAG AA contrast minimums:** 4.5:1 for body text, 3:1 for large text
  (≥18pt or 14pt bold) and UI components.
- **Don't rely on color alone** to convey meaning. Sale badges need text
  ("Sale"), not just red.
- **The merchant can break contrast** by choosing weird colors. Default
  color schemes must pass AA; document this for merchants.

### Skip link

`layout/theme.liquid` should have a skip link as the first focusable element:

```liquid
<a class="skip-to-content-link" href="#MainContent">
  {{ 'accessibility.skip_to_text' | t }}
</a>
```

```css
.skip-to-content-link {
  position: absolute;
  top: 0;
  left: 0;
  transform: translateY(-100%);
  z-index: 1000;
}
.skip-to-content-link:focus {
  transform: translateY(0);
}
```

And the main content area:
```liquid
<main id="MainContent" role="main">
  ...
</main>
```

### Announcements (aria-live)

When something changes without a page navigation — cart update, form
validation, search results — announce it:

```liquid
<div class="visually-hidden" role="status" aria-live="polite">
  <!-- updated by JS when cart changes -->
</div>
```

The `.visually-hidden` class hides visually but keeps content available
to screen readers:

```css
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0,0,0,0);
  white-space: nowrap;
  border: 0;
}
```

## Internationalization

### Every user-visible string is translatable

- **In Liquid templates/sections/blocks/snippets:** use `{{ 'key.path' | t }}`
- **In schema (JSON):** use `"t:key.path"` references
- **Never hardcode user-visible English.**

Inline strings are a reviewer reject.

### Locale file structure

```
locales/
├── en.default.json           # required, primary
├── en.default.schema.json    # required, for schema references
├── fr.json
├── fr.schema.json
├── de.json
├── ...
```

`en.default.json` is referenced from runtime Liquid. `en.default.schema.json`
is for the theme editor schema. Keep both. Theme Check errors on missing
default locale or unmatching keys.

### Key naming conventions

Dotted snake_case, organized by feature:

```json
{
  "accessibility": {
    "skip_to_text": "Skip to content",
    "close": "Close"
  },
  "cart": {
    "title": "Your cart",
    "empty": "Your cart is empty",
    "item_count": {
      "one": "{{ count }} item",
      "other": "{{ count }} items"
    }
  },
  "products": {
    "add_to_cart": "Add to cart",
    "sold_out": "Sold out"
  }
}
```

### Pluralization

Use the `one` / `other` keys with the `t` filter:

```liquid
{{ 'cart.item_count' | t: count: cart.item_count }}
```

Shopify selects the right plural form based on count and locale.

### Currency and locale formatting

- **Prices:** `{{ price | money }}` — always. Never manually format.
- **Money without currency:** `{{ price | money_without_currency }}`
- **Dates:** `{{ article.published_at | date: format: 'date' }}` (uses
  format defined in locale file's `date_formats`).
- **Numbers:** Shopify handles based on shop locale.

### Multi-currency / markets

Use Shopify's Markets feature; the storefront's `cart` and `localization`
objects expose available currencies/languages. Add a localization form in
the footer:

```liquid
{%- form 'localization', id: 'FooterLocalizationForm' -%}
  <!-- country selector -->
  <!-- language selector -->
{%- endform -%}
```

### RTL

Themes should support RTL languages (Arabic, Hebrew). The `<html>` tag
gets `dir="rtl"` automatically from Shopify when an RTL language is
active:

```liquid
<html lang="{{ request.locale.iso_code }}" dir="{% if request.locale.iso_code == 'ar' or request.locale.iso_code == 'he' %}rtl{% else %}ltr{% endif %}">
```

Or simpler — set per-locale via `dir` in the locale file. Then write CSS
using logical properties:

```css
.product-card {
  margin-inline-start: var(--space-md);  /* not margin-left */
  padding-inline: var(--space-sm);       /* not padding-left/right */
  text-align: start;                      /* not left */
}
```

## Common mistakes

- ❌ Hardcoded English strings anywhere user-visible
- ❌ Missing `alt` on images
- ❌ `outline: none` without a focus replacement
- ❌ `<div onclick>` instead of `<button>`
- ❌ Modals without focus trap, Escape, or focus restoration
- ❌ `aria-label` redundant with visible text
- ❌ Skipped heading levels
- ❌ Missing `en.default.schema.json`
- ❌ Translation keys present in one locale but missing in another
- ❌ Manual currency formatting instead of `| money`
- ❌ Physical CSS properties (`left`/`right`) instead of logical
  (`inline-start`/`inline-end`)

## Before you finish

- [ ] Tab through every page; everything interactive is reachable
- [ ] Visible focus on every interactive element
- [ ] All images have `alt`
- [ ] All user-visible strings via `| t`
- [ ] All schema strings via `t:` references
- [ ] Default locale file has every key referenced
- [ ] Color schemes pass WCAG AA contrast
- [ ] Skip link present in `theme.liquid`
- [ ] Screen reader smoke test on a key flow (e.g. add-to-cart)
- [ ] `shopify theme check` flags no a11y or i18n offenses

## References

- Shopify accessibility: https://shopify.dev/docs/storefronts/themes/best-practices/accessibility
- i18n: https://shopify.dev/docs/storefronts/themes/architecture/locales
- WCAG 2.1: https://www.w3.org/WAI/WCAG21/quickref/
