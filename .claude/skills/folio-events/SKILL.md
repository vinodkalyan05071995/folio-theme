---
name: folio-events
description: Folio's client-side event bus and cart helpers in frontend/entrypoints/theme.js: EVENTS (folio:cart-updated, folio:cart-error, folio:variant-changed), emit and on, cart.addForm / change / update with section re-rendering, registerCartSection, fetchSections and swapFrom. Load whenever a change touches add-to-cart, cart mutations, the cart drawer, variant selection, quick view or any component that must react to another.
---

# Events and cart helpers — Folio

```js
import { EVENTS, emit, on, cart, registerCartSection, fetchSections, swapFrom } from '@theme';
```

## Events

| Name | Detail | Emitted by |
|---|---|---|
| `EVENTS.cartUpdated` (`folio:cart-updated`) | `{ action: 'add' \| 'change' \| 'update', item?, cart?, sections, source }` | `cart.addForm`, `cart.change`, `cart.update` |
| `EVENTS.cartError` (`folio:cart-error`) | `{ message, source }` | the same helpers on failure |
| `EVENTS.variantChanged` (`folio:variant-changed`) | `{ variant, sectionId }` | `<product-info>` after an option change |

`on(name, handler)` returns an unsubscribe function; call it in
`disconnectedCallback`.

## Cart

- `cart.addForm(formData, source)`: posts to `cart_add_url`; pass a `FormData`
  with `id` and `quantity` (and properties or `selling_plan` when present).
- `cart.change(line, quantity, source)` and `cart.update(updates, source)`.
- `registerCartSection(id)`: a component that renders cart state registers its
  section id once; every cart request then asks Shopify for that section's HTML
  and the event carries parsed documents in `detail.sections`.
- `<cart-items>` (frontend/entrypoints/cart.js) listens for `cartUpdated`, swaps its markup and
  opens the drawer after an add. Quick view and the card options panel close
  themselves on that event.
- With the cart type set to "page", `cart.addForm` goes to the cart page after a
  successful add. On failure it throws a translated message; the caller shows it.

## Section rendering

`fetchSections(url, [ids])` returns a map of id to Document; `swapFrom(doc, selector)`
replaces a live node. `<product-info>` re-renders `[region-id]` nodes after a
variant change, so any block that must update per variant wraps its output in
`<div region-id="something-{{ block.id }}">`.

## Rules

- Never call `fetch('/cart/add.js')` directly; go through `cart` so sections and
  events stay consistent.
- Read `strings()` for user-facing text (`addToCart`, `soldOut`, `unavailable`,
  `cartError`, `loading`), which `layout/theme.liquid` fills from the locale.
- Announce results with `announce(message)` for screen readers.
