---
name: shopify-metafields-metaobjects
description: Use when displaying custom data — product/variant/collection
  metafields, metaobjects, references (file, page, collection, product,
  metaobject), or rich content (rich text, dimensions, ratings, color).
  Triggers on "metafield", "metaobject", "metafield_tag", "custom data",
  "rich text metafield", "reference metafield", "specifications",
  "FAQ metaobject", "size guide", "metafield list".
---

# Shopify Metafields and Metaobjects

## Use this skill when

- Displaying any `product.metafields.*`, `variant.metafields.*`,
  `collection.metafields.*`, `shop.metafields.*`, or `customer.metafields.*`
- Working with metaobjects (defined custom types — FAQ, brand, store
  location, etc.)
- Building UI for spec tables, ingredient lists, size guides, related
  resources
- Linking products/variants via metafield references
- Filtering collections by metafield (storefront filter integration)

Metafields and metaobjects are how modern Shopify themes surface
brand-specific data without hardcoding. Master them and merchants can
build rich, custom product pages without touching code.

## Quick conceptual map

| Concept | What it is | Lives on |
|---|---|---|
| **Metafield** | A single typed field attached to a resource | Product, variant, collection, customer, order, page, blog, article, shop |
| **Metaobject** | A reusable structured type with multiple fields | Standalone (managed in admin → Content → Metaobjects) |
| **Metafield reference** | A metafield whose value is another resource (or a metaobject) | A pointer, dereferenced via `.value` |
| **Metaobject reference (metafield)** | Specifically a metafield that points to a metaobject entry | One link from a resource to a metaobject |

Use **metafields** for resource-specific data (this product's care
instructions). Use **metaobjects** for reusable structured types (a
library of certifications, FAQs, store locations referenced by many
products).

## Accessing metafields in Liquid

```liquid
{{ product.metafields.<namespace>.<key> }}
```

- **Namespace** is the merchant's grouping (commonly `custom`, `shopify`,
  or a custom one).
- **Key** is the field name.

To get the *value*, append `.value`:

```liquid
{{ product.metafields.custom.material.value }}
```

To check existence safely:

```liquid
{%- if product.metafields.custom.material != blank -%}
  <p>{{ product.metafields.custom.material.value | escape }}</p>
{%- endif -%}
```

**Why `!= blank` and not the `.value`:** the metafield object itself
exists or doesn't; checking `.value` for nil works too but is less
idiomatic.

## The `metafield_tag` filter — the right default

For most cases, **`metafield_tag` is the right way to render**. It
outputs type-appropriate HTML with semantic classes:

```liquid
{{ product.metafields.custom.material | metafield_tag }}
```

- Single-line text → `<span class="metafield-single_line_text_field">…</span>`
- Multi-line text → `<p class="metafield-multi_line_text_field">…</p>`
- Rich text → properly rendered HTML
- File reference (image) → `<img>` tag
- File reference (video) → `<video>` tag
- URL → `<a>` tag
- Number → `<span>`
- Dimension/Weight/Volume → composite span with value and unit
- Boolean → `<span>` with "true" or "false"
- Date / date_time → `<time>` tag

The output is **already escaped and safe**. Don't add `| escape`.

`metafield_tag` does NOT support all list metafield types — currently
**`list.single_line_text_field` and `list.metaobject_reference`** are
the supported list types. For other lists, iterate manually.

## Metafield types — the comprehensive map

### Scalar text

```liquid
{{ product.metafields.custom.care.value | escape }}
```

- `single_line_text_field` → string
- `multi_line_text_field` → string with `\n` line breaks
- `rich_text_field` → object; render with `metafield_tag` or
  `{{ ... | metafield_tag }}`. **Don't `| escape`** — it's already safe HTML.
- `url` → string (Shopify validates URL)
- `color` → hex string like `#ff0000`

### Numbers

- `number_integer` → integer
- `number_decimal` → decimal
- `rating` → object with `value`, `scale_min`, `scale_max`

```liquid
{%- assign rating = product.metafields.reviews.average_rating.value -%}
<p>{{ rating.value }} out of {{ rating.scale_max }}</p>
```

### Dates and times

```liquid
{{ product.metafields.custom.release_date.value | date: format: 'date' }}
```

### Dimensions, weights, volumes

These are objects with `value` and `unit`:

```liquid
{%- assign weight = product.metafields.custom.weight.value -%}
{{ weight.value }} {{ weight.unit }}
```

### Booleans

```liquid
{%- if product.metafields.custom.is_vegan.value == true -%}
  <span class="badge">{{ 'product.vegan' | t }}</span>
{%- endif -%}
```

### File references

`.value` returns an object (image, video, generic file). Use the right
filter:

```liquid
{%- comment -%} Image file reference {%- endcomment -%}
{{ product.metafields.custom.size_chart.value
   | image_url: width: 1200
   | image_tag: loading: 'lazy', alt: 'Size chart' }}

{%- comment -%} Generic file (PDF, etc.) {%- endcomment -%}
<a href="{{ product.metafields.custom.spec_sheet.value }}" download>
  {{ 'product.download_spec' | t }}
</a>
```

### Resource references

Reference metafields point to other Shopify resources:

```liquid
{%- comment -%} Related product reference {%- endcomment -%}
{%- assign related = product.metafields.custom.related_product.value -%}
{%- if related -%}
  <a href="{{ related.url }}">{{ related.title | escape }}</a>
{%- endif -%}

{%- comment -%} Collection reference {%- endcomment -%}
{%- assign related_collection = product.metafields.custom.featured_in.value -%}
{%- if related_collection -%}
  <a href="{{ related_collection.url }}">{{ related_collection.title }}</a>
{%- endif -%}
```

Once dereferenced, you have the full resource object — `related.title`,
`related.featured_image`, `related.price`, etc.

## List metafields

A list metafield is one whose definition is "list of X". Liquid returns
an array.

```liquid
{%- comment -%} List of strings {%- endcomment -%}
{%- assign tags = product.metafields.custom.feature_tags.value -%}
{%- if tags.size > 0 -%}
  <ul>
    {%- for tag in tags -%}
      <li>{{ tag | escape }}</li>
    {%- endfor -%}
  </ul>
{%- endif -%}

{%- comment -%} List of product references {%- endcomment -%}
{%- assign suggested = product.metafields.custom.suggested_products.value -%}
{%- for suggested_product in suggested -%}
  {%- render 'product-card', product: suggested_product -%}
{%- endfor -%}
```

To check if a metafield is a list:

```liquid
{%- if product.metafields.custom.feature_tags.list? -%}
  {%- comment -%} treat as list {%- endcomment -%}
{%- endif -%}
```

## Metaobjects

A metaobject is a structured type. The merchant defines its shape
(fields) once in admin → Settings → Custom data → Metaobjects, then
creates entries (instances).

### Accessing metaobjects

**Via a reference metafield** (the common case):

```liquid
{%- assign brand = product.metafields.custom.brand.value -%}
{%- if brand -%}
  <div class="brand-card">
    <img src="{{ brand.logo.value | image_url: width: 200 }}" alt="{{ brand.name }}">
    <h3>{{ brand.name }}</h3>
    <p>{{ brand.description | metafield_tag }}</p>
    <a href="{{ brand.website }}">{{ brand.website }}</a>
  </div>
{%- endif -%}
```

The metaobject's fields become direct property access (`.name`,
`.logo`, `.description`).

**Via the global `metaobjects` object** (when you know the type and handle):

```liquid
{%- assign location = metaobjects.store_location.flagship -%}
{{ location.address }}
```

`metaobjects.<type>.<handle>` reaches a specific entry by handle.

**Iterating all entries of a type:**

```liquid
{%- for testimonial in metaobjects.testimonial.values -%}
  <blockquote>
    <p>{{ testimonial.quote }}</p>
    <cite>— {{ testimonial.author }}</cite>
  </blockquote>
{%- endfor -%}
```

`.values` returns all entries (active ones, if the metaobject has the
`publishable` capability enabled).

### Metaobject system properties

```liquid
{{ metaobject.system.handle }}  {# url-safe handle #}
{{ metaobject.system.id }}      {# numeric ID #}
{{ metaobject.system.type }}    {# type identifier #}
{{ metaobject.system.url }}     {# URL if the metaobject has a dedicated page #}
```

`metaobject.system.url` is for metaobject types with their own templates
(`templates/metaobject/<type>.json`) — useful for things like brand
pages or store locator entries.

### A common pattern: per-product FAQ from metaobjects

Setup in admin:
- Metaobject type `faq` with fields `question` (text) and `answer` (rich text)
- Product metafield `custom.faqs` of type "list of metaobject references"
  pointing to `faq`

Liquid:

```liquid
{%- comment -%} sections/product-faq.liquid {%- endcomment -%}
{%- assign faqs = product.metafields.custom.faqs.value -%}
{%- if faqs.size > 0 -%}
  <section class="product-faq">
    <h2>{{ 'product.faq.title' | t }}</h2>
    {%- for faq in faqs -%}
      <details class="faq-item">
        <summary>{{ faq.question | escape }}</summary>
        <div class="faq-item__answer">{{ faq.answer | metafield_tag }}</div>
      </details>
    {%- endfor -%}
  </section>
{%- endif -%}
```

### A common pattern: ingredient library

Setup:
- Metaobject `ingredient` with fields `name` (text), `description`
  (text), `image` (file reference), `sustainability_score` (integer)
- Product metafield `custom.ingredients` (list of metaobject references)

Liquid:

```liquid
{%- assign ingredients = product.metafields.custom.ingredients.value -%}
{%- if ingredients.size > 0 -%}
  <ul class="ingredient-list">
    {%- for ingredient in ingredients -%}
      <li class="ingredient-card">
        {%- if ingredient.image.value -%}
          {{ ingredient.image.value | image_url: width: 300 | image_tag: loading: 'lazy', alt: ingredient.name }}
        {%- endif -%}
        <h3>{{ ingredient.name }}</h3>
        <p>{{ ingredient.description | escape }}</p>
        {%- if ingredient.sustainability_score -%}
          <p>{{ 'product.sustainability' | t }}: {{ ingredient.sustainability_score }}/10</p>
        {%- endif -%}
      </li>
    {%- endfor -%}
  </ul>
{%- endif -%}
```

## Building theme blocks around metafields

For a Theme Store theme, expose metafield displays as theme blocks so
merchants can drop them into product pages wherever they want.

```liquid
{%- comment -%} blocks/metafield-text.liquid {%- endcomment -%}
{%- assign meta = product.metafields[block.settings.namespace][block.settings.key] -%}
{%- if meta != blank -%}
  <div class="block-metafield" {{ block.shopify_attributes }}>
    {%- if block.settings.label != blank -%}
      <h3 class="block-metafield__label">{{ block.settings.label | escape }}</h3>
    {%- endif -%}
    <div class="block-metafield__content">{{ meta | metafield_tag }}</div>
  </div>
{%- endif -%}

{% schema %}
{
  "name": "Metafield",
  "settings": [
    {
      "type": "text",
      "id": "label",
      "label": "Label",
      "info": "Optional heading to display before the metafield value."
    },
    {
      "type": "text",
      "id": "namespace",
      "label": "Namespace",
      "default": "custom",
      "info": "The metafield namespace (e.g. 'custom' or 'shopify')."
    },
    {
      "type": "text",
      "id": "key",
      "label": "Key",
      "info": "The metafield key (e.g. 'material' or 'care_instructions')."
    }
  ],
  "presets": [{ "name": "Metafield" }]
}
{% endschema %}
```

**Even better**, expose a section that uses dynamic sources: the block's
`type` is text/richtext/etc. and merchants connect a metafield via the
"connect dynamic source" button in the theme editor. This is the path
that requires no namespace/key typing:

```liquid
{%- comment -%} blocks/_spec.liquid {%- endcomment -%}
<div class="block-spec" {{ block.shopify_attributes }}>
  <dt>{{ block.settings.label | escape }}</dt>
  <dd>{{ block.settings.value }}</dd>
</div>

{% schema %}
{
  "name": "Specification",
  "settings": [
    { "type": "text", "id": "label", "label": "Label", "default": "Material" },
    { "type": "text", "id": "value", "label": "Value", "info": "Connect a metafield with the dynamic source button." }
  ],
  "presets": [{ "name": "Specification" }]
}
{% endschema %}
```

When merchants click the dynamic-source button (the database icon next
to a setting in the editor), they pick a metafield. The value of
`block.settings.value` at render time is the live metafield content.
**This is the recommended modern pattern** — no Liquid changes needed
when merchants add new metafields.

## Metafield filtering on collections and search

Metafields can power storefront filters when:

1. The merchant enables them in admin → Search & Discovery → Filters
2. The metafield type is `boolean`, `single_line_text_field`,
   `number_integer`, `number_decimal`, or a metaobject reference

The filter UI in the collection page (see `shopify-collection-page`
skill) automatically picks these up from `collection.filters` — no
extra work in Liquid. Just don't filter on metafield types that aren't
filterable.

For visual filters (color swatches, fabric images), the metafield must
reference a metaobject that has a `color` or `image` field. The Search
& Discovery app surfaces swatch metaobjects automatically.

## Deprecated and gotcha types

Older metafield types that **don't work with `metafield_tag`** and have
limited Liquid support:

- `integer` (replaced by `number_integer`)
- `string` (replaced by `single_line_text_field`)
- `json_string` (replaced by `json`)

If you find these in a theme, they pre-date 2022. Migration is a
merchant action (recreate as the new type), not a theme change.

`json` metafields return parsed JSON as a hash/array. Useful for
arbitrary structured data, but lose the type-safe rendering of
`metafield_tag`.

## Performance

- **Each metafield access is cheap** but they aren't free. Don't loop
  over all products and check 10 metafields each on a collection grid.
- **Metaobject `.values` returns ALL entries** of that type. For types
  with many entries (hundreds of FAQs), this loads everything. Use
  references from products instead of fetching by type when you only
  need a few.
- **Reference dereferencing makes an internal lookup.** Cache results in
  a Liquid variable instead of repeating the access.

## Common mistakes

- ❌ Forgetting `.value` and outputting the metafield object directly
  (gives the wrong rendering)
- ❌ Escaping `metafield_tag` output (it's already safe; you get double-encoded HTML)
- ❌ `| escape` on rich text metafields (strips the formatting)
- ❌ Treating list metafields as scalar (`{{ list_metafield.value }}` is
  an array, not a string)
- ❌ Hardcoding namespace/key in many places — make a snippet
- ❌ Building dynamic-source theme blocks but forgetting they need
  matching setting types
- ❌ Loading all metaobject entries of a type when references suffice
- ❌ Forgetting that some list types don't work with `metafield_tag`
- ❌ Not checking `!= blank` before rendering (empty metafields render
  as empty markup, which is usually fine but sometimes ugly)
- ❌ Using deprecated `integer` / `string` / `json_string` types in new
  metafield definitions

## Before you finish

- [ ] Every metafield access checks for blank/nil before rendering
- [ ] `metafield_tag` is used for typical render cases
- [ ] Rich text metafields are NOT escaped
- [ ] List metafields are iterated with `for`
- [ ] Reference metafields dereference via `.value`
- [ ] Theme blocks with metafield content use dynamic sources where
      possible
- [ ] Metaobject access uses `.system` for handle/id/url
- [ ] No deprecated types (`integer`, `string`, `json_string`) in new code
- [ ] `validate_theme` clean

## References

- `metafield` object: https://shopify.dev/docs/api/liquid/objects/metafield
- `metafield_tag` filter: https://shopify.dev/docs/api/liquid/filters/metafield_tag
- `metaobject` object: https://shopify.dev/docs/api/liquid/objects/metaobject
- Metafield types: https://shopify.dev/docs/apps/build/custom-data/metafields/list-of-data-types
- Metafields and metaobjects (admin): https://help.shopify.com/manual/custom-data
