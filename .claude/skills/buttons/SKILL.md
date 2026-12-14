---
name: buttons
description: Button and control authoring for Folio. Covers .button, .button--secondary, .button--full, .icon-button, placeholder links, busy and disabled states, and the sentence-case, no-arrow copy rules. Load when adding any button, link-as-button, icon button or call to action.
---

# Buttons — Folio

All buttons share one component in `frontend/entrypoints/base.scss`. Pills by default; the
"Button shape" theme setting switches radius through `--button-radius`.

| Class | Use |
|---|---|
| `.button` | Primary: `--color-button` background, `--color-button-text` text |
| `.button.button--secondary` | Outlined: transparent, `--color-foreground` border and text; inverts on hover |
| `.button--full` | Stretch to the container (cart drawer, mobile forms) |
| `.icon-button` | 44px round control for icons only; needs `aria-label` |
| `.link` / `.link-plain` | Inline text links; underline on `.link` only |

## Markup

```liquid
<a class="button" href="{{ section.settings.button_link }}">{{ section.settings.button_label | escape }}</a>
<button type="button" class="button button--secondary">{{ 'general.continue_shopping' | t }}</button>
<button type="button" class="icon-button" close-dialog aria-label="{{ 'accessibility.close' | t }}">
  {% render 'icon', name: 'close' %}
</button>
```

A button with an icon and a label puts the icon first and wraps the text in
`<span class="button__label">` so scripts can swap the label without losing the icon.

## Placeholder links

When a merchant has not set a link yet, render the button with
`role="link" aria-disabled="true"` and no `href`. Base CSS keeps it at full
contrast (it is a placeholder, not a disabled control). Only real disabled
controls (`disabled`, `aria-disabled` without `role="link"`) dim to 45%.

## States

- Busy: set `aria-busy="true"`; the label fades while the request runs.
- Disabled: the `disabled` attribute; never fake it with a class.
- Focus: inherited global `:focus-visible` ring. Do not set `outline: none`
  without a replacement.

## Copy

Sentence case, a verb first ("Add to cart", "Shop the sale"), no arrows or
chevron glyphs in the text, no all caps. Labels come from `locales/en.default.json`
or a setting; never hard-code English in Liquid.
