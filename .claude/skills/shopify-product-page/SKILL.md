---
name: shopify-product-page
description: Use when working on the product template (templates/product.json),
  main product section, variant pickers, product media galleries, product
  forms, related products, recommendations, recently viewed, product
  metafields display, sticky add-to-cart, or any product-page-specific
  feature. Triggers on "product page", "product template", "variant",
  "variant picker", "add to cart", "media gallery", "PDP", "buy button".
---

# Shopify Product Page

## Use this skill when

- Creating or editing `templates/product.json`
- Working on `sections/main-product.liquid` or any product-page section
- Building or modifying variant pickers, swatches, option selectors
- Working on product media galleries
- Adding product metafields displays (specs, ingredients, size guides)
- Building related-products or recommendations
- Reviewing the product page for Theme Store compliance

The product page is the conversion-critical page. Get it wrong and the
theme fails review. Most Theme Store rejections involve PDP issues.

## Required elements (Theme Store enforces)

Every product page must have:

- [ ] Product **title**, **price**, **description**
- [ ] **Variant picker** for all option types (and a fallback for products
      without variants)
- [ ] **Quantity selector** (respect inventory limits)
- [ ] **Add to cart button** (disabled with clear messaging when
      unavailable)
- [ ] **Accelerated checkout buttons** via `{{ form | payment_button }}`
- [ ] **Product media gallery** with all media (images, videos, 3D models)
- [ ] **Sold-out** and **low stock** indicators
- [ ] **Pickup availability** widget for stores with locations
- [ ] **Share** functionality
- [ ] **Structured data** (`<script type="application/ld+json">` Product
      schema)
- [ ] Section accepts `{ "type": "@app" }` blocks for reviews, upsells,
      etc.

## The product form — the critical piece

```liquid
{%- form 'product',
      product,
      id: product_form_id,
      class: 'product-form',
      data-product-id: product.id,
      novalidate: 'novalidate'
-%}
  <input type="hidden" name="id" value="{{ product.selected_or_first_available_variant.id }}">

  {%- comment -%} Variant picker {%- endcomment -%}
  {%- render 'variant-picker', product: product, block: block -%}

  {%- comment -%} Quantity {%- endcomment -%}
  <quantity-input>
    <button type="button" name="minus" aria-label="{{ 'products.quantity.decrease' | t }}">−</button>
    <input
      type="number"
      name="quantity"
      value="1"
      min="1"
      {%- if product.selected_or_first_available_variant.inventory_management == 'shopify' and product.selected_or_first_available_variant.inventory_policy == 'deny' -%}
        max="{{ product.selected_or_first_available_variant.inventory_quantity }}"
      {%- endif -%}
      aria-label="{{ 'products.quantity.label' | t }}"
    >
    <button type="button" name="plus" aria-label="{{ 'products.quantity.increase' | t }}">+</button>
  </quantity-input>

  {%- comment -%} Add to cart {%- endcomment -%}
  <button
    type="submit"
    name="add"
    class="button button--primary"
    {%- if product.selected_or_first_available_variant.available == false -%}disabled{%- endif -%}
  >
    {%- if product.selected_or_first_available_variant.available -%}
      {{ 'products.product.add_to_cart' | t }}
    {%- else -%}
      {{ 'products.product.sold_out' | t }}
    {%- endif -%}
  </button>

  {%- comment -%} Accelerated checkout — REQUIRED for Theme Store {%- endcomment -%}
  {{ form | payment_button }}
{%- endform -%}
```

Notes:
- `selected_or_first_available_variant` is the right starting point — it
  picks an available variant if the current selection isn't available.
- The hidden `id` input is what tells Shopify which variant to add.
- `payment_button` renders Shop Pay, Apple Pay, Google Pay, etc. based on
  store config. **It's a Theme Store requirement.**

## Variant picker patterns

Shopify lifted the variant cap to **2,048 per product** (from 100, in late
2025). This means option pickers can have far more values than before.
Design with that in mind:

- **Color/swatch**: visual swatches, never a dropdown. Render from
  variant images or a `color` metafield mapping.
- **Size**: pills (buttons) for small option sets, dropdown if more than
  ~12 values.
- **Multi-option products** (size × color × material): pills/swatches for
  the first option (usually color), dropdowns or pills for the rest.

```liquid
{%- comment -%} snippets/variant-picker.liquid {%- endcomment -%}
{%- if product.has_only_default_variant -%}
  {%- comment -%} Single-variant product — just the hidden ID is enough {%- endcomment -%}
{%- else -%}
  <variant-selects data-product-url="{{ product.url }}">
    {%- for option in product.options_with_values -%}
      <fieldset class="product-form__input">
        <legend>{{ option.name }}: <span data-selected-value="{{ option.name }}">{{ option.selected_value }}</span></legend>
        {%- for value in option.values -%}
          <input
            type="radio"
            id="Option-{{ section.id }}-{{ forloop.index0 }}-{{ forloop.index }}"
            name="{{ option.name }}"
            value="{{ value | escape }}"
            form="{{ product_form_id }}"
            {%- if option.selected_value == value -%}checked{%- endif -%}
          >
          <label for="Option-{{ section.id }}-{{ forloop.index0 }}-{{ forloop.index }}">{{ value }}</label>
        {%- endfor -%}
      </fieldset>
    {%- endfor -%}
    <script type="application/json">
      {{ product.variants | json }}
    </script>
  </variant-selects>
{%- endif -%}
```

The `<script type="application/json">{{ product.variants | json }}</script>`
pattern is how you ship variant data to client-side JS without an extra
API call. The `<variant-selects>` Web Component reads it, listens for
input changes, finds the matching variant, updates the hidden ID, URL,
price, and media.

### Handling unavailable / sold-out option values

Don't hide unavailable option values — show them but mark them as
unavailable (struck-through, lower opacity). This is a UX best practice
and Shopify's own themes follow it:

```liquid
{%- assign matching_variant = product.variants | where: option.name | first -%}
{%- unless matching_variant.available -%}
  <label class="is-unavailable">{{ value }}</label>
{%- endunless -%}
```

(In practice, the JS logic for "which combinations are available" is more
complex; mirror Dawn or Horizon's `<variant-selects>` implementation.)

## Media gallery

```liquid
<media-gallery role="region" aria-label="{{ 'products.product.media.gallery_label' | t }}">
  <ul class="product__media-list">
    {%- for media in product.media -%}
      <li class="product__media-item" data-media-id="{{ media.id }}">
        {%- case media.media_type -%}
          {%- when 'image' -%}
            {{ media
               | image_url: width: 1500
               | image_tag:
                 loading: forloop.first | default: 'lazy' | replace: 'true', 'eager',
                 fetchpriority: forloop.first | default: '' | replace: 'true', 'high',
                 sizes: '(min-width: 750px) 50vw, 100vw',
                 widths: '275, 550, 750, 1100, 1500, 2200',
                 alt: media.alt | default: product.title | escape }}
          {%- when 'video' -%}
            {{ media | video_tag: image_size: '1500x', loop: false, controls: true, muted: false }}
          {%- when 'external_video' -%}
            {{ media | external_video_tag }}
          {%- when 'model' -%}
            {{ media | model_viewer_tag: image_size: '1500x', toggleable: true }}
        {%- endcase -%}
      </li>
    {%- endfor -%}
  </ul>
</media-gallery>
```

**Critical:** the first media item is the LCP image on most product
pages. It must be `loading: 'eager'` and `fetchpriority: 'high'`. All
others are lazy. (The Liquid above uses a hack with `forloop.first` —
clean it up with proper conditionals in your real code.)

**250 media item cap.** A product can have up to 250 media items
combined (images + videos + 3D models). Don't render all 250 inline if
the merchant is at that limit — paginate or use a lightbox.

### Variant-image switching

When a variant has an assigned image, selecting that variant should
scroll/switch the gallery to that image. The `<variant-selects>`
component emits an event on change; `<media-gallery>` listens and
focuses the right `data-media-id`:

```js
class MediaGallery extends HTMLElement {
  connectedCallback() {
    document.addEventListener('variant:change', this.handleVariantChange);
  }
  handleVariantChange = (e) => {
    const featuredMedia = e.detail.variant?.featured_media;
    if (!featuredMedia) return;
    const item = this.querySelector(`[data-media-id="${featuredMedia.id}"]`);
    item?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
}
```

## Inventory and availability messaging

```liquid
{%- assign variant = product.selected_or_first_available_variant -%}
{%- if variant.available == false -%}
  <p class="product__status product__status--sold-out">
    {{ 'products.product.sold_out' | t }}
  </p>
{%- elsif variant.inventory_management == 'shopify' and variant.inventory_quantity > 0 and variant.inventory_quantity <= 10 -%}
  <p class="product__status product__status--low-stock">
    {{ 'products.product.low_stock_html' | t: count: variant.inventory_quantity }}
  </p>
{%- elsif variant.available -%}
  <p class="product__status product__status--in-stock">
    {{ 'products.product.in_stock' | t }}
  </p>
{%- endif -%}
```

Threshold is a merchant setting; don't hardcode 10. Pull from
`block.settings.low_stock_threshold` or `section.settings`.

## Pickup availability (required if store has locations)

```liquid
<pickup-availability
  data-product-page-color-scheme="{{ section.settings.color_scheme }}"
  data-variant-id="{{ product.selected_or_first_available_variant.id }}"
></pickup-availability>
```

This Web Component fetches availability from
`/variants/{variant_id}/?section_id=pickup-availability` and renders the
result. Required by Theme Store if the merchant has physical locations.

## Structured data

```liquid
<script type="application/ld+json">
  {
    "@context": "http://schema.org/",
    "@type": "Product",
    "name": {{ product.title | json }},
    "url": {{ shop.url | append: product.url | json }},
    "image": [{{ product.featured_image | image_url: width: 1500 | prepend: 'https:' | json }}],
    "description": {{ product.description | strip_html | json }},
    "brand": { "@type": "Brand", "name": {{ product.vendor | json }} },
    "sku": {{ product.selected_or_first_available_variant.sku | json }},
    "offers": [{%- for variant in product.variants -%}
      {
        "@type": "Offer",
        "sku": {{ variant.sku | json }},
        "availability": "{%- if variant.available -%}https://schema.org/InStock{%- else -%}https://schema.org/OutOfStock{%- endif -%}",
        "price": {{ variant.price | money_without_currency | replace: ',', '.' | json }},
        "priceCurrency": {{ cart.currency.iso_code | json }},
        "url": {{ shop.url | append: variant.url | json }}
      }{%- unless forloop.last -%},{%- endunless -%}
    {%- endfor -%}]
  }
</script>
```

This is non-trivial to get right and varies for digital products, gift
cards, and bundles. Test with Google's Rich Results Test before
shipping.

## Recommendations and related products

Use the Product Recommendations API:

```liquid
<product-recommendations
  data-url="{{ routes.product_recommendations_url }}?section_id={{ section.id }}&product_id={{ product.id }}&limit=4"
></product-recommendations>
```

The component fetches the section asynchronously and replaces its
content. This keeps the initial product page fast (recommendations are
below the fold) and lets the recommendation engine work via Shopify's
backend.

## Metafields display

Common pattern: surface custom product data (ingredients, materials,
care instructions, size guide) via metafields.

```liquid
{%- if product.metafields.custom.ingredients -%}
  <details class="product__accordion">
    <summary>{{ 'products.product.ingredients' | t }}</summary>
    <div class="rte">{{ product.metafields.custom.ingredients | metafield_tag }}</div>
  </details>
{%- endif -%}
```

`metafield_tag` is the right filter — it handles all metafield types
(rich text, references, files) correctly. Don't `{{ ... | escape }}` —
`metafield_tag` is safe by default.

For Theme Store, expose metafield display via theme blocks so merchants
can drop them into the product page wherever they want:

```liquid
{%- comment -%} blocks/metafield.liquid {%- endcomment -%}
{%- assign m = product.metafields[block.settings.namespace][block.settings.key] -%}
{%- if m != blank -%}
  <div class="block-metafield" {{ block.shopify_attributes }}>
    {%- if block.settings.label != blank -%}
      <h3>{{ block.settings.label | escape }}</h3>
    {%- endif -%}
    {{ m | metafield_tag }}
  </div>
{%- endif -%}
```

## Sticky add-to-cart (mobile)

A floating bar that appears when the merchant's add-to-cart scrolls off:

```liquid
<sticky-buy-button class="sticky-buy" data-product-form-id="{{ product_form_id }}">
  <!-- mirrored mini variant of the buy button -->
</sticky-buy-button>
```

Implement via IntersectionObserver: when the main `<add-to-cart>`
intersects the viewport, hide the sticky; when it doesn't, show.
Don't show on desktop unless the merchant opts in via setting.

## Page sections beyond main-product

A complete product template typically composes these sections:

```json
{
  "sections": {
    "main": { "type": "main-product" },
    "description": { "type": "product-description" },
    "complementary": { "type": "complementary-products" },
    "recommendations": { "type": "product-recommendations" },
    "recently-viewed": { "type": "recently-viewed-products" }
  },
  "order": ["main", "description", "complementary", "recommendations", "recently-viewed"]
}
```

Splitting "description" out of "main" lets merchants add sections between
the buy box and the long description (image-with-text, FAQ, video).

## Performance gotchas specific to product pages

- **LCP is almost always the first media item.** Eager + high priority.
- **Don't preload all variant images** — only the featured ones. Lazy-load
  the rest of the gallery.
- **Defer recommendations.** They're below the fold; load async.
- **Variant JSON can be large** for products with many variants. With
  the new 2,048 cap, products with hundreds of variants may ship 100+KB
  of inline JSON. Strip unused fields:
  ```liquid
  {{ product.variants | map: 'id' | json }}
  ```
  (or build a stripped object server-side).
- **Don't query collections from a product page** — `collections['x']`
  inside the product template is expensive and rarely needed.

## Common mistakes

- ❌ Missing `payment_button` (accelerated checkout)
- ❌ Hiding sold-out variants instead of marking them unavailable
- ❌ LCP image lazy-loaded
- ❌ Sticky buy bar with broken JS (or no Escape handling)
- ❌ Missing structured data
- ❌ Pickup availability omitted on stores with locations
- ❌ Variant URL not updated on selection (breaks share/back-button)
- ❌ Inventory threshold hardcoded instead of merchant-controlled
- ❌ No `@app` block support in main-product section
- ❌ Form `id` missing (accelerated checkout breaks without it)
- ❌ Hidden variant `id` input missing or stale after selection

## Before you finish

- [ ] Add-to-cart works for single-variant products
- [ ] Add-to-cart works for multi-variant products
- [ ] Sold-out variant: button disabled, clear message
- [ ] Out-of-stock product: handled gracefully
- [ ] Pre-order product (if supported)
- [ ] Variant selection updates: URL, price, image, inventory message
- [ ] LCP image: eager, fetchpriority high
- [ ] Accelerated checkout buttons render
- [ ] Pickup availability renders (if shop has locations)
- [ ] Structured data validates in Google Rich Results Test
- [ ] Theme block for app blocks present
- [ ] Mobile sticky buy button works without breaking accessibility
- [ ] `validate_theme` clean

## References

- Product variants: https://shopify.dev/docs/storefronts/themes/product-merchandising/variants
- Product media: https://shopify.dev/docs/storefronts/themes/product-merchandising/media
- Product form: https://shopify.dev/docs/api/liquid/tags/form#product
- Product recommendations: https://shopify.dev/docs/storefronts/themes/navigation-search/recommendations
