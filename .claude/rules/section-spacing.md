# Rule: section padding settings

Every section that renders a `.section` wrapper exposes its own top and bottom
padding, as the last two settings under a "Spacing" header. Never write
`padding-block` on a section root in CSS; the shared `.section` rule in
`frontend/entrypoints/base.scss` reads the variables.

## Root element (exact pattern)

```liquid
<div
  class="my-section section color-{{ section.settings.color_scheme }}"
  style="--padding-top: {{ section.settings.padding_top }}px; --padding-bottom: {{ section.settings.padding_bottom }}px;"
>
```

Both variables are always emitted. A root that already has a `style` attribute
puts them first inside it.

## Schema (always last, after content and color settings)

```json
{ "type": "header", "content": "t:labels.header_spacing" },
{ "type": "range", "id": "padding_top", "label": "t:labels.padding_top", "min": 0, "max": 160, "step": 4, "unit": "px", "default": 96 },
{ "type": "range", "id": "padding_bottom", "label": "t:labels.padding_bottom", "min": 0, "max": 160, "step": 4, "unit": "px", "default": 96 }
```

## How `.section` consumes them

```css
.section {
  --padding-scale: 0.5;                     /* phones */
  padding-block:
    calc(var(--padding-top, var(--section-spacing)) * var(--padding-scale) * var(--pad-top, 1))
    calc(var(--padding-bottom, var(--section-spacing)) * var(--padding-scale) * var(--pad-bottom, 1));
}
@media (min-width: 750px)  { .section { --padding-scale: 0.75; } }
@media (min-width: 1100px) { .section { --padding-scale: 1; } }
```

- The value is the desktop padding; tablets get 75% and phones 50% of it.
- `--pad-top` / `--pad-bottom` multipliers (page headers and the cover
  use half the top spacing) still apply on top of the setting.
- Sections without the settings (header, drawers, popups, hidden render
  sections) fall back to the global `--section-spacing`.
