# Rule: Theme Store submission requirements

Every change must keep the theme submittable to the Shopify Theme Store. Each
entry quotes or paraphrases the requirement, then says how this repo meets it
and how to check. Numbers match the sections of Shopify's "Theme Store
requirements" page (§1–§22). Last synced with the live page: 2026-12-09.
Pre-submission audit and testing workflow: the `shopify-theme-store-checklist`
skill. When unsure what a requirement means, search the docs with
`mcp__shopify-dev-mcp__search_docs_chunks` rather than guessing.

## 10. Assets

> No Sass, no minified `.css` or `.js` (except ES6 and third-party libraries).

- Source lives in `frontend/` (SCSS and ES modules); `npm run build` (Vite) writes unminified CSS and JS to `assets/`, which is what ships. Never edit `assets/` by hand, never commit a minified file, and `frontend/` is never uploaded (Shopify CLI only pushes theme directories).
- Shared runtime is `frontend/entrypoints/theme.js`, imported as `@theme` in source and resolved through the generated import map (`snippets/importmap.liquid`) at runtime.

## 8. Consistency and functionality

> Rich-text output (h1–h6, blockquotes, ul, ol) must be consistent across templates, matching blog, product and collection descriptions.

- Rich text shares one set of styles (`.rte` in `frontend/entrypoints/base.scss`). Never restyle RTE output per section.

> Scripts must be hosted on Shopify's servers, except approved third-party libraries.

- JS is served from `assets/` via `asset_url` through the generated `snippets/vite-tag.liquid`. No CDN URLs other than Shopify's own, no external fonts.

> No JavaScript that interferes with or augments native Shopify features in the theme editor or admin.

- `Shopify.designMode` / `request.design_mode` may only adjust our own rendering, never the editor UI.

> Links to Shopify domains need `rel="nofollow"`. Assets use protocol-relative URLs; hard-coded `http`/`https` is not permitted.

- Check new `.liquid` for `href="https://…shopify` without `nofollow`, and for hard-coded `http(s)://` asset links.

> Licenses for all third-party plugins and images.

- No third-party libraries are bundled. Image rights are a manual check.

> No app-dependent functionality, and no app-like features needing API access (wishlists, appointment scheduling, cart-level discount codes, Instagram feeds). No misleading data or fake urgency (fictitious countdown timers, stock levels, viewer counts).

- Countdown, stock and low-stock UI must come from real data (a merchant-set end date, real `variant.inventory_quantity`). Never randomised or looping.
- Do not build wishlists, appointment scheduling or social feeds into the theme. A cart discount-code input is named as app-like; treat it as a review risk.

## 4. Features — all must be supported

Sections Everywhere (OS 2.0) first, then:

- **Discounts:** item and order discount amounts in cart, checkout and order templates; supported on the cart page.
- **Accelerated checkout buttons** on product and cart pages, enabled by default; branded button colors never modified.
- **Faceted search filtering** on collection and search pages (availability, price, type, vendor, variant options).
- **Gift card template**, **image focal points**, **`page_image`** for social sharing.
- **Country and language selection** when the store sells in several currencies/languages, following Shopify's selector UX guidelines.
- **Multi-level menus**, **newsletter signup**, **pickup availability** on the product page.
- **Related** and **complementary product recommendations** on product pages.
- **Rich product media** (3D, video, YouTube/Vimeo) in the product template, featured product section and quick view.
- **Search template + predictive search**.
- **Selling plans** shown in the cart; **Shop Pay Installments** banner on the product page.
- **Unit pricing** on collection, product and cart pages; **variant images**.
- **Follow on Shop** via the `login_button` filter, colors unmodified.
- **Account component** `<shopify-account>` in the header, visible on desktop and mobile.

## 5. Templates, sections and blocks

- Required files: `layout/theme.liquid`; JSON templates `404`, `article`, `blog`, `cart`, `collection`, `index`, `list-collections`, `page`, `page.contact`, `password`, `product`, `search`; `templates/gift_card.liquid`; `config/settings_data.json`, `config/settings_schema.json`.
- All templates support sections (JSON), except customer account, gift card and checkout.
- A Custom Liquid section (`sections/custom-section.liquid`, `liquid` setting) available on every section template, and a Custom Liquid block (with a `liquid` setting) wherever an `@app` block is accepted. Add the block before the first section that accepts app blocks ships.
- Header and footer render inside section groups (`sections/header-group.json`, `footer-group.json`).
- The main product section is built from blocks (price, vendor, description… each a block) and accepts `@app` blocks; so does the featured product section.
- Never commit `config/markets.json`.

## 6. Lighthouse

- Theme Store minimum: average **≥ 60 performance** and **≥ 90 accessibility** across home, product and collection pages, on desktop and mobile, on Shopify's benchmark dataset. Sections must hold real images and content when measured.
- Check regularly with the Shopify Lighthouse CI GitHub Action; never test on empty sections.

## 7. Page output (never truncate titles)

- **Layout:** `<html lang="{{ request.locale.iso_code }}">`; URLs from the `routes` object; never parse or modify `content_for_header`; payment icons, if shown, via `shop.enabled_payment_types` with `payment_type_svg_tag` or `payment_type_img_url`, full color.
- **Product:** untruncated title, price, unit price, compare-at price, description, option names and values; every image viewable, mixed ratios don't break the layout; variant image shown on select; options as separate selectors; quantity; add-to-cart disabled or replaced for unavailable/sold-out; price, compare-at and sold-out update on variant change; first available variant on load; `cart.taxes_included`; recommendations, rich media, accelerated checkout (on by default), pickup availability, Shop Pay Installments; swatches via `swatch.color` and `swatch.image`. Gift card products take a recipient (`form.email`, `form.name`, `form.message`, `send_on`).
- **Collection:** `collection.title`, `description`, `image`; cards with an untruncated title linking to `product.url`, price, `variant.unit_price`, at least one media; sort; empty-collection message; `product.price_varies` → range `price_min`–`price_max`; sale badge or `compare_at_price_max`; pagination or lazy loading; grid survives mixed ratios.
- **Collection list:** untruncated `collection.title`, `collection.featured_image`, pagination or lazy loading.
- **Cart:** line `title`, `unit_price`, `image`, `final_price`, `quantity`, `options_with_values`; `cart.total_price`; `cart.taxes_included`; a checkout button that submits the cart form; per-line editable quantity that refreshes all lines; empty-cart message; notes, selling plans, automatic discounts, accelerated checkout (on by default).
- **Page:** `page.title`, `page.content`, plus a contact-form alternate template.
- **Blog/article:** `blog.title`; lists show an untruncated linked title, `article.image`, `article.excerpt_or_content` (never `article.content`), paginated; articles use `published_at` (never `created_at`); paginated comments working without moderation, with success and error messages.
- **Search:** no-results message; mixed object types via `object_type`; pagination or lazy loading.
- **404:** clear "not found" plus a way forward (search or home link).
- **Password:** logo or `shop.name`, `shop.password_message`, `storefront_password` form.
- **Gift card:** code, QR code **≥ 120 × 120px**, Apple Wallet pass, logo or `shop.name`.

## 9. Browser compatibility

Desktop: Safari (latest 2), Chrome and Firefox (latest 3), Edge (latest 2). Mobile: iOS Safari (latest 2), Chrome Mobile (latest 3), Samsung Internet (latest 2). Browsing and purchasing must work in Instagram, Facebook and Pinterest webviews.

## 11. SEO / 13. Social

- Title, meta description and canonical URL (`snippets/meta-tags.liquid`); Google rich product snippets (structured data).
- No `templates/robots.txt.liquid`.
- Open Graph and Twitter card tags; a set of social icons; social placeholder text left empty.

## 12. Accessibility (WCAG 2.2 AA is this repo's bar; see `section-definition-of-done.md`)

- Everything keyboard-reachable including dropdown navigation, with a visible focus state; focus order follows DOM order.
- Every `<img>` has `alt`; product images use `image.alt` or `image_tag: alt:`.
- Unique input IDs with matching `<label for>`; valid HTML.
- Contrast **4.5:1** for body text; **3:1** for text over 18pt and for non-text elements (borders, icons).
- Touch targets **≥ 24 × 24 CSS px** (inline body text and other WCAG exceptions excluded); h1–h6 visibly different.

## 14–17. Settings, fonts, colors, images

- `theme_info` in `settings_schema.json`. Labels grammatically correct, sentence case, American English, no `&`, declarative (no questions), active voice, buttons start with a verb, the section subject stated once in its heading.
- Descriptive option names, never numbered (`Position 1`), except colors and palettes. Plain words: "Horizontal position" not "X position", "Button label" not "CTA label".
- Terminology (use → not): home page → homepage; top bar → meta-nav, search bar; bottom bar → below footer, legal; slideshow → slider; checkout → check out; heading → title; subheading → sub-heading; body text → main text; signup → sign-up; favicon → shortcut icon; sidebar → side bar; button label → button name; social media → social; social media icons → social media buttons; navigation / main menu / secondary menu / footer menu → menu; cart type → Ajax cart; `.png` → PNG. **use** = an action with a next step, **show** = toggling a basic element, **enable** = apps or large layout changes.
- Spec formats: `64 x 64px required`, `3:2 aspect ratio recommended`, `1200 x 300px .jpg recommended`, `32 words max`, "Use basic HTML to format text".
- Section names by function (Header, Slideshow, Image gallery); preset names by content type (Image and text, Columns). Preset placeholders: image icon for non-product images, logo icon for logo lists, lifestyle image for slideshows / full-width / overlaid-text images, YouTube ID `_9VUPq3SxOc` for videos.
- Every setting has a `label`. Defaults explain the setting, never Lorem Ipsum or demo copy. Header/footer `link_list` defaults are `main-menu` or `footer`. Resource defaults must exist in every store. Metaobject settings use standard definitions only.
- Editor changes show in the preview (re-init on `shopify:section:load`).
- A favicon setting; the logo works at any aspect ratio.
- Fonts only through `font_picker` with a currently available default (e.g. `work_sans_n6`); load bold, italic and bold-italic via `font_modify` (`snippets/css-variables.liquid`). No custom fonts.
- At least 4 colors via `color` settings; every background color has a matching foreground color.
- Responsive images (`image_url` + `image_tag` with `widths`/`sizes`), loaded only when needed. Small icons exempt.

## Not code, but blocks a release

- Theme Store exclusive; no designer credits or affiliate links in theme files (§1).
- Fundamentally unique (§2). Only Shopify's **Skeleton Theme v1.0.0 release** is an approved base, never `main`, Dawn or Horizon code. Identity must not be reproducible by settings or cosmetic tweaks (spacing, color/type swaps, gradients, dividers, blurs, animation tweaks are "insufficient").
- §3 is a hard gate, every checkpoint: distinctive art direction for a target merchant type, quality imagery, cohesive palette, clear grid and hierarchy, layouts that survive varying content, no over-abundance of fonts, consistent buttons/links/forms, merchant-friendly grouped settings, frictionless shopping, a realistic demo with no placeholder copy.
- Theme and preset names: 1–2 words, under 30 characters, unique, not a Shopify product, company, industry, platform or SEO term; one preset takes the theme's name; extra presets ship templates under `/listings/<preset>/` (§18). Each preset installs matching its demo store's layout, colors and typography.
- Version number and release notes on every submission (§19).
- Every preset has at least one demo store (§20): a client transfer store from the Dev Dashboard (dev stores can't be transferred), matching the preset's industry and catalog size; Bogus Gateway or Shopify Payments test mode only; authentic copy; no apps (limited exceptions for free review/translation apps); no text or buttons baked into images; no GIFs mistakable for theme features; `powered_by_link` unaltered; asset rights obtained.
- Documentation and a public support contact form, ready before launch and linked from the listing (§21): docs match the settings copy and include an FAQ; form fields are name, email, store URL (with example), problem description, file upload, auto-responder, theme name if several, subject.
- Reply to merchant support within two business days; fix critical bugs immediately (§22). `.json` files hold no demo-store-specific resources (custom metafields, `shopify://` URLs).
