---
name: drawer
description: Drawer, dialog and popover authoring for Folio. Covers the native <dialog class="drawer"> contract, the open-dialog / close-dialog / light-dismiss / scroll-lock attributes, openDialog and closeDialog helpers with the [closing] exit animation, the drawer--start and quick view modal variants, and focus rules. Load whenever a section needs a slide-in panel, side drawer, modal, sheet or overlay.
---

# Drawers and dialogs — Folio

Everything overlay-like is a native `<dialog>`. Focus trapping, Escape and focus
return come from the browser; theme.js adds openers, animated close and scroll lock.

## Markup

```liquid
<dialog id="cart-drawer" class="drawer" aria-labelledby="CartDrawerTitle" light-dismiss scroll-lock>
  <div class="drawer__header">
    <h2 class="drawer__title" id="CartDrawerTitle" tabindex="-1">{{ 'cart.title' | t }}</h2>
    <button type="button" class="icon-button" close-dialog aria-label="{{ 'accessibility.close' | t }}">
      {% render 'icon', name: 'close' %}
    </button>
  </div>
  <div class="drawer__body">…</div>
  <div class="drawer__footer">…</div>
</dialog>

<button type="button" class="icon-button" open-dialog="cart-drawer" aria-controls="cart-drawer">…</button>
```

| Attribute | Effect |
|---|---|
| `open-dialog="<id>"` on any element | theme.js calls `showModal()` and sets `aria-expanded` on the opener |
| `close-dialog` inside the dialog | closes with the exit animation |
| `light-dismiss` on the dialog | a click on the backdrop closes it |
| `scroll-lock` on the dialog | `html` stops scrolling while it is open |

From a script: `import { openDialog, closeDialog } from '@theme'`. Always close
through `closeDialog(dialog)`; it sets `[closing]`, waits for the animation, then
calls `close()`. Escape is routed through it too.

## Variants

- `.drawer` slides in from the end edge; `.drawer--start` from the start edge
  (menu). Width `min(30rem, 100vw - 1rem)`, inset `0.5rem`, radius `--radius-lg`.
- Quick view (`.quick-view-dialog` in `frontend/styles/components/component-product-card.scss`) is a
  bottom sheet on phones and a centred modal from 750px: `inset: 0; margin: auto;
  height: fit-content` (a fixed dialog with `inset: 0` and `height: auto` would
  stretch to the viewport).
- Small in-card popovers (the product card options panel) are not dialogs: a
  `hidden` element toggled by `aria-expanded`, closed on outside click and Escape.

## Animations

Entry uses `drawer-in` / `drawer-in-start` on `[open]`; exit uses `drawer-out`
on `[closing]` with `--ease-in`. Add a variant by overriding `animation-name` for
both states. Durations are the tokens `--duration-short` (160 ms) and
`--duration-medium` (320 ms); reduced motion skips the exit animation.

## Rules

- One `<h2 class="drawer__title" tabindex="-1">` per dialog, referenced by
  `aria-labelledby`; focus it after async content loads.
- Everything a script reads is an attribute (`cart-root`, `quick-view-body`), not a class.
- The dialog must be in the layout or a section that renders on every page it is
  opened from (`sections/cart-drawer.liquid` is rendered by `layout/theme.liquid`).
