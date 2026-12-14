# Folio theme

Shopify Theme Store theme (Online Store 2.0). Design direction: `docs/design-direction.md`.
Binding rules live in `.claude/rules/`; house patterns in `.claude/skills/` (buttons,
motion, carousel, drawer, accordion, product-card, folio-events, image-optimization,
placeholder-svg-tag, theme-performance-practices, hallmark for the design floor and gates,
unslop for the signs of slop and the pass order).

## Build and preview

- Source: `frontend/entrypoints/*.js` and `*.scss`, `frontend/styles/sections/*.scss`,
  `frontend/styles/components/*.scss`. Shared helpers import from `@theme`.
- `assets/` is Vite output (unminified, committed). Never edit it by hand; the next build
  overwrites it. `snippets/vite-tag.liquid` and `snippets/importmap.liquid` are generated too.
- Sections load their CSS/JS with `{% render 'vite-tag' with '@styles/sections/section-<name>.scss' %}`
  and `{% render 'vite-tag' with '<name>.js' %}`. Small section-only CSS may use `{% stylesheet %}`.
- `npm run dev` = `shopify theme dev` (development environment, port 9292) + `vite build --watch`.
  `npm run build` for a one-off build. `npm run lint` = biome + stylelint + `shopify theme check`.
- Preview only through the local dev server. Never `shopify theme push`/publish. Git pushes, when
  asked for, go to `develop` or the current branch only.

## Checks before reporting done

`npm run lint`, `npm run build` (assets must match sources), and `validate_theme` from the
Shopify dev MCP. Leave everything in the working tree; never commit or push unasked.
