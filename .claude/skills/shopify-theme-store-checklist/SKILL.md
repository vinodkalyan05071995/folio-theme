---
name: shopify-theme-store-checklist
description: Use when preparing a theme for Shopify Theme Store submission, auditing a feature or section for review-readiness, setting up a store with Shopify's testing assets, or running Shopify's own pre-submission test checklist. Triggers on "Theme Store", "submission", "requirements", "review-ready", "test the theme", "testing assets", "Lighthouse", "BrowserStack".
---

# Shopify Theme Store checklist and testing

Two halves: **what the theme must satisfy** (the requirements, §1–§22) and
**how Shopify expects you to test it** (the test-theme pages: testing assets,
the review checklist, performance, accessibility, browsers). Both last synced
with the live docs on 2026-12-09. Section-by-section requirement detail with
how this repo meets each one: `.claude/rules/theme-store-requirements.md`.

Treat every item as a hard gate. Reviewers reject on any miss, and a
poorly tested theme is rejected without further review. For anything
ambiguous, search the docs with `mcp__shopify-dev-mcp__search_docs_chunks`
before deciding.

## Part 1 — Requirements gates

### Required features (§4, §5)

- [ ] Sections Everywhere: JSON templates for 404, article, blog, cart, collection, index, list-collections, page, page.contact, password, product, search; plus `gift_card.liquid`, `layout/theme.liquid`, `settings_data.json`, `settings_schema.json`
- [ ] Custom Liquid **section** on all section templates and Custom Liquid **block** wherever an `@app` block goes, each with a `liquid` setting
- [ ] Header and footer in section groups
- [ ] Main product section built from blocks; `@app` blocks in main product and featured product
- [ ] Discounts (item + order) shown in cart, checkout and order templates
- [ ] Accelerated checkout on product and cart, on by default, branded colors untouched
- [ ] Faceted filtering (availability, price, type, vendor, variant options) on collection **and** search
- [ ] Gift card template; image focal points; `page_image` for social sharing
- [ ] Country and language selectors per Shopify's UX guidelines
- [ ] Multi-level menus; newsletter signup; pickup availability on product
- [ ] Related **and** complementary recommendations on product
- [ ] Rich media (3D, video, YouTube/Vimeo) in product template, featured product and quick view
- [ ] Search template + predictive search
- [ ] Selling plans in cart; Shop Pay Installments banner on product
- [ ] Unit pricing on collection, product and cart; variant images
- [ ] Follow on Shop (`login_button`), colors untouched
- [ ] `<shopify-account>` in the header, visible on desktop and mobile
- [ ] Pagination or lazy loading on collection, collection list, blog and search
- [ ] Swatches via `swatch.color` / `swatch.image`; sold-out and unavailable variants disabled or crossed out
- [ ] No `config/markets.json`

### Design, uniqueness, browsers (§2, §3, §9)

- [ ] Base is Shopify Skeleton **v1.0.0 release** only (not `main`, not Dawn, not Horizon); identity not reproducible by settings or cosmetic tweaks
- [ ] Every §3 checkpoint: distinctive art direction for a target merchant, quality imagery, cohesive palette, clear grid and hierarchy, layouts survive varying content, no over-abundance of fonts, consistent buttons/links/forms, merchant-friendly grouped settings, frictionless shopping
- [ ] Safari 2 / Chrome 3 / Firefox 3 / Edge 2 latest; iOS Safari 2, Chrome Mobile 3, Samsung Internet 2; Instagram, Facebook and Pinterest webviews can browse and buy
- [ ] §8: RTE styled the same everywhere; no JS touching the editor/admin; licences for third-party code and images; nothing app-like; no fake urgency

### Naming, metadata, presets (§18, §19)

- [ ] Theme and preset names 1–2 words, under 30 characters, unique, not a Shopify product/company/industry/platform/SEO term
- [ ] One preset carries the theme's name; extra presets ship templates under `/listings/<preset>/`
- [ ] Each preset installs looking like its demo store (layout, colors, typography)
- [ ] Version number and release notes on every submission
- [ ] `theme_info` complete: `theme_name`, `theme_version`, `theme_author`, `theme_documentation_url`, `theme_support_url`

### Performance (§6, §10, §17)

- [ ] Lighthouse average **≥ 60 performance** and **≥ 90 accessibility** across home, product and collection, desktop and mobile, on the benchmark dataset, with real content in every section
- [ ] No minified CSS/JS of our own; no `.scss` in the theme
- [ ] LCP image eager with `fetchpriority="high"`; everything else lazy; no render-blocking external resources; CLS < 0.1 (images carry width/height)
- [ ] No external CDNs other than Shopify's; no jQuery/Bootstrap-class frameworks

### Accessibility (§12)

- [ ] Contrast 4.5:1 body, 3:1 for text over 18pt and for borders/icons
- [ ] Fully keyboard operable including dropdown navigation; focus order = DOM order; visible focus everywhere
- [ ] Touch targets ≥ 24 × 24 CSS px; h1–h6 visibly distinct; one `<h1>` per page
- [ ] Unique input IDs with matching `<label for>`; valid HTML; every image has `alt`
- [ ] Modals and drawers: focus trap, Escape closes, focus returns (see `section-definition-of-done.md`)
- [ ] Skip link in `theme.liquid`; form errors announced via `aria-live`

### Settings copy (§14–§16)

- [ ] Sentence case, American English, no `&`, no questions, active voice, buttons start with a verb; descriptive option names; the terminology table in the rule
- [ ] Every setting labelled; defaults explain the setting, never Lorem Ipsum; header/footer `link_list` defaults `main-menu`/`footer`; resource defaults exist in every store; standard metaobject definitions only
- [ ] Favicon setting; logo works at any ratio; `font_picker` only with bold/italic/bold-italic via `font_modify`; ≥ 4 colors, each background paired with a foreground

### Code quality

- [ ] `npm run lint` clean (Biome, Stylelint, Theme Check); `shopify theme check --fail-level suggestion` reviewed
- [ ] No deprecated Liquid (`include`, `img_url`, `img_tag`); no parenthesised or `||` conditions
- [ ] No subdirectories in `sections/`, `blocks/`, `snippets/`, `assets/`
- [ ] All strings via `| t` / `t:`; money via `| money`; logical CSS properties for RTL

### Not code (§1, §20–§22)

- [ ] Theme Store exclusive; no designer credits or affiliate links
- [ ] One demo store per preset: client transfer store, matching industry and catalog size, Bogus Gateway or Shopify Payments test mode, authentic copy, no apps (free review/translation apps excepted), no text baked into images, `powered_by_link` unaltered, asset rights obtained
- [ ] Public documentation (with FAQ, matching settings copy) and a support contact form, linked from the listing; support replies within two business days; critical bugs fixed immediately

## Part 2 — Testing, Shopify's way

Shopify's test-theme guidance has five areas. Do them in this order; the
review checklist needs the testing assets first.

### 2.1 Populate the dev store with the testing assets

Two product CSVs, imported through the admin products import:

| CSV | Purpose |
|---|---|
| `theme-store-testing-shop-product-data.csv` | What the theme review team tests with |
| `theme-performance-shop-product-data.csv` | The Lighthouse benchmark dataset; also gives enough products/collections for pagination tests |

CSV import cannot set these up; do them by hand after import:

- **Inventory:** with multiple locations all quantities import as 0. Set varying quantities on everything except **Bowtie (Rich Product Media)** (leave it sold out). Make **Socks (two options)** have per-variant quantities including some 0 and some N/A, so it has sold-out *and* unavailable variants.
- **Local pickup:** enable locations, add 5+, enable local pickup, disable it for one location. On **Enamel pin (1 option)** (or any 5-variant product) set: V1 in stock everywhere; V2 in stock at one location only; V3 at two locations, sold out at one; V4 only at the location without pickup; V5 sold out everywhere.
- **Unit pricing:** store address in the EU or Switzerland; set different unit prices per variant on a multi-variant product.
- **Rich media:** on **Bowtie** add two 3D models (Shopify's sample models), one YouTube, one Vimeo, one MP4; set all its variants to 0 so the rich media previews on the collection card.
- **Selling plans:** install a subscription app; only apps can create them.
- **Shop Pay Installments:** US store address; use **Socks (2 options)** (varying prices).
- **Follow on Shop:** install the Shop sales channel; Shopify Payments test mode.
- **Menus:** build single-, two- and three-level menus with 10+ items and 30–60-character titles for the header tests.

### 2.2 Run Shopify's review checklist

Run in both the theme editor and the storefront. The numbers are Shopify's.

**Home page** — add 3 slideshows, 5 featured products (3 the same product), 3 featured collections, 1 collection list, 3 image-with-text, 1 newsletter, 1 rich text, 1 blog posts, 2 video; keep adding until the page has **25 sections**. Nothing may break.

**Header** — long store name as logo fallback (30–40 chars, no spaces); logo at 16:9, 4:3, 3:2, 1:1 portrait and landscape, transparent PNG, scaling, positions; menus of 10+ items, 1/2/3 levels, 30–60-char titles at every level; mega menu if present. Store name/logo, icons and navigation must stay fully visible and accessible.

**Footer** — 5 columns/blocks (or the max), multiple menus, 10+ items, 30–60-char titles, all social links; newsletter form input, submit, error handling, success message.

**Every section** (announcement bar, slideshow, featured product/collection, collection list, image with text, newsletter, rich text, blog posts, video, and **each section unique to this theme**):
- 2–3 instances of the same section on one page
- text: heading; subheading 60 chars; description; plain text 60–100 chars; rich text with one, two and three line breaks and a 40–50-word paragraph; rich text ≥ 1000 chars where it's a body field
- links: internal, external, same window, new window; link styling shows it's clickable
- buttons: one-word label 30 chars no spaces; multi-word 30 chars
- images: 2048px (retina) and 1024px; 16:9, 4:3, 3:2, 1:1 at 72ppi in portrait and landscape
- slideshow: max slides (or 10), autoplay on several at once, controls work during autoplay
- featured product: duplicates don't break; pick variants on a duplicate; add one to cart
- collection list: max collections (or 10), one without an image falls back to first product or title; long, one-word and multi-word titles
- blog posts: mixed image ratios; long/one-word/multi-word titles
- video: YouTube, Vimeo, MP4; controls present

**Password page** — logo fallback incl. hyphenated name, logo ratios, transparent PNG; email field submit/error/success; **500+ char** password message; background images 2048/1024 at all ratios.

**Collection list page** — long/one-word/multi-word titles, all ratios, one collection with no image.

**Collection page** — single-word tag (30 chars) and 20+ tags, combined filters don't break; limited products on first load; pagination truncates at 5+ pages; view more / infinite scroll if present; product titles and vendors one-word 30 chars and multi-word 30–60; grid at all ratios; add-to-cart disabled/replaced for sold-out or unavailable; sold-out badge.

**Product page** — run on each configuration: no variants; on sale; one option; multiple options with mixed inventory incl. out-of-stock and unavailable; three options; **100 variants**; no image; mixed media (image, video, 3D, AR, MP4); unit price. Variant change must update price, media, SKU, buttons (disable add-to-cart and accelerated checkout), selectors (cross out/disable), unit price, Installments banner, pickup banner, inventory. Images: none, all ratios, PNG, zoom. Swatches: can be disabled; upload instructions clear. Description ≥ 1000 chars with links and images rendering as in the RTE. Error when adding more than available.

**Blog** — all ratios; filter by one tag and 20+ tags; many posts: pagination shows 5 pages initially, view more / infinite scroll.
**Article** — ≥ 1000 chars, links, images; comments input/submit/error/success, paginated past the limit; image ratios.
**Cart (page, drawer or modal)** — enough lines to scroll; quantity 0 removes; over-quantity error; automatic discounts update live; cart notes.
**Search** — limited results on first load; pagination truncates at 5+ pages; view more / infinite scroll / filtering / list vs grid if present; no-results handling.
**Page** — one-word 30-char and multi-word 30–60-char titles; **≥ 3000 chars**; links; image as in RTE. **Contact page** — mandatory fields, submit, error, success.
**Gift card page** — logo fallback incl. hyphens, logo ratios, transparent PNG, positions; code never cut off.

**Link sharing** — share to social platforms; the sharing image appears (Facebook sharing debugger, Twitter card validator).
**Local pickup** — V1 banner + "Check availability at other stores" lists all 5; V2 banner, link reads "View store information"; V3 banner shows available/unavailable, link lists only 2; V4 banner removed; V5 banner removed and button reads "Sold out"; banner updates on variant change.
**Unit pricing** — updates on variant change; shown on product, collection cards, cart and customer order page.
**Rich media** — 3D viewable/movable on desktop and mobile; "View in your space" on mobile; both AR objects; video controls, mute, play/pause; variant media shown on select; media types don't break collection cards.
**Selling plans** — shown in cart and on the customer order page.

### 2.3 Performance and accessibility

- Lighthouse on home, product and collection, desktop and mobile, against the performance CSV data. Average ≥ 60 / ≥ 90.
- Wire the Shopify Lighthouse CI GitHub Action so every PR reports scores.
- Run the `section-qa` agent's accessibility pass and the Playwright suite (`npm test`) on each section.

### 2.4 Browsers

- Matrix from §9; use BrowserStack for the releases you don't have.
- **Disable JavaScript** in DevTools: navigation and the product form must still work.

### 2.5 People

- Theme Check (`npm run lint:theme`) during development, not only before submission.
- Have someone outside the team test it.

## Pages reviewers spot-check, in order

1. Home with each preset · 2. Product (default, many variants, gift card) · 3. Collection with filters and sort · 4. Collection list · 5. Search (empty and with results) · 6. Cart in every mode · 7. Account via `<shopify-account>` · 8. Blog and article · 9. Page and contact · 10. 404 · 11. Gift card (code, QR ≥ 120 × 120px, Apple Wallet) · 12. Password

## Common rejection patterns

Lighthouse below 60/90 · derived from Dawn/Horizon · app-like features or fake urgency · credits or affiliate links · untranslated strings · images without alt · default color scheme failing contrast · cart ignoring discounts · missing accelerated checkout · Theme Check errors · external font/asset hosts · subdirectories in sections/snippets/assets · jQuery · deprecated Liquid · demo store with Lorem Ipsum

## References

- Theme Store requirements: https://shopify.dev/docs/storefronts/themes/store/requirements
- Test your theme: https://shopify.dev/docs/storefronts/themes/store/test-theme
- Review checklist: https://shopify.dev/docs/storefronts/themes/store/test-theme/checklist
- Testing assets: https://shopify.dev/docs/storefronts/themes/store/test-theme/assets
- Submit: https://shopify.dev/docs/storefronts/themes/store/review-process/submit-theme
