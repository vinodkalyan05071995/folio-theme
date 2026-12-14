---
name: accordion
description: Collapsible content in Folio. Covers the native <details details-animate> pattern (height tween from theme.js), the product collapsible block, FAQ rows and the cart order note. Load whenever a section or block needs an accordion, collapsible, disclosure, FAQ, "show more" or any toggle that hides and reveals content. Never hand-roll a JS click toggle.
---

# Accordion — Folio

Folio uses the native `<details>` element. A delegated handler in `frontend/entrypoints/theme.js`
("Animated <details>") tweens the element height open and closed when the element
carries the `details-animate` attribute, and skips the tween under
`prefers-reduced-motion`. No component to register, no JS to write.

## Markup

```liquid
<details class="product-collapsible" details-animate {% if block.settings.open %}open{% endif %} {{ block.shopify_attributes }}>
  <summary class="product-collapsible__summary">
    <span>{{ block.settings.title | escape }}</span>
    {% render 'icon', name: 'plus', class: 'product-collapsible__icon' %}
  </summary>
  <div class="product-collapsible__content rte">
    {{ block.settings.content }}
  </div>
</details>
```

Existing instances to copy from: `blocks/_product-collapsible.liquid`,
`sections/faq.liquid` (`.faq__row`), `sections/cart-drawer.liquid` (order note).

## CSS contract

- Style the `summary` as a row: `display: flex; justify-content: space-between;
  min-height: 3.5rem; cursor: pointer; list-style: none;` and hide the marker with
  `summary::-webkit-details-marker { display: none; }`.
- Use the `plus` icon and rotate it 45deg on `details[open]` for the close state:
  `transition: transform var(--duration-short) var(--ease-out)`.
- Panels sit on `var(--color-surface)` with `var(--radius-md)`; adjacent rows stack
  with a small gap, never a drop shadow.
- Do not animate `height` in CSS; theme.js sets it during the tween and clears it.

## Accessibility

- `summary` is the accessible button; put the heading text inside it (FAQ wraps an
  `<h3>` in the summary).
- Keep `open` on the first row only when a setting asks for it (`open_first`).
- Rich content inside the panel uses the `rte` class so headings, lists and links
  match the rest of the theme.
