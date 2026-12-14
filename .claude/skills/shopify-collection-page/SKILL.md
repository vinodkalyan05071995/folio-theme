---
name: shopify-collection-page
description: Use when working on collection templates (templates/collection.json),
  product grids, storefront filters, sorting, pagination, collection list
  pages, or "list of products" UI. Triggers on "collection page",
  "collection template", "product grid", "filter", "facet", "sort by",
  "pagination", "filter sidebar", "products in collection", "collection list".
---

# Shopify Collection Page

## Use this skill when

- Creating or editing `templates/collection.json`
- Working on `sections/main-collection-product-grid.liquid` or any
  collection-page section
- Implementing storefront filters (faceted filtering)
- Implementing sort options
- Pagination or infinite scroll
- Creating the "list of collections" page (`templates/list-collections.json`)
- Reviewing the collection page for Theme Store compliance

Collection pages are the second-most-critical conversion surface after
the product page. They're where merchandising lives and where filter UX
makes or breaks a category browsing flow.

## What a complete collection page needs

- [ ] **Collection header** — title, description, optional image
- [ ] **Filter UI** — sidebar (desktop) and bottom-sheet/drawer (mobile)
- [ ] **Sort dropdown** — by relevance, price, date, best selling, etc.
- [ ] **Product grid** — responsive, with consistent card sizes
- [ ] **Pagination** OR **load more** (merchant setting)
- [ ] **Active filters bar** with individual remove buttons
- [ ] **Result count** ("Showing 24 of 156")
- [ ] **Empty state** when no products match filters
- [ ] **Loading state** during filter/sort changes
- [ ] **Section accepts `@app` blocks** for merchandising apps

## Two filter implementations — pick storefront filters

Shopify supports two filter methods. **Always use storefront filters**
for new themes:

| Method | When to use |
|---|---|
| **Storefront filters** (Liquid `collection.filters`) | All new themes. Merchant configures via Search & Discovery app. |
| **Tag-based filters** (older) | Don't use. Legacy compatibility only. |

Storefront filters work on collection pages AND search results pages
using the same primitives. Build the filter UI once, render it in both
places.

**Limitation to know:** collections with over 5,000 products don't
display filters. Document this for merchants targeting massive catalogs.

## The collection template

```json
// templates/collection.json
{
  "sections": {
    "banner": { "type": "collection-banner" },
    "product-grid": { "type": "main-collection-product-grid" }
  },
  "order": ["banner", "product-grid"]
}
```

Splitting banner from grid lets merchants drop sections in between
(image-with-text, value props, etc.) without rebuilding.

## The product grid section

```liquid
{%- comment -%} sections/main-collection-product-grid.liquid {%- endcomment -%}
{%- paginate collection.products by section.settings.products_per_page -%}
  <section class="collection" id="ProductGridContainer">

    {%- comment -%} Filter + sort toolbar {%- endcomment -%}
    {%- if section.settings.enable_filtering or section.settings.enable_sorting -%}
      <facets-form>
        <form id="FacetFiltersForm" class="facets">
          {%- comment -%} Mobile filter toggle {%- endcomment -%}
          <button type="button" class="facets__open-mobile" aria-controls="FacetFiltersList">
            {{ 'collection.filter_and_sort' | t }}
          </button>

          {%- comment -%} Filters {%- endcomment -%}
          {%- if section.settings.enable_filtering -%}
            <fieldset id="FacetFiltersList" class="facets__list">
              <legend class="visually-hidden">{{ 'collection.filters' | t }}</legend>
              {%- for filter in collection.filters -%}
                {%- render 'facet', filter: filter -%}
              {%- endfor -%}
            </fieldset>
          {%- endif -%}

          {%- comment -%} Sort {%- endcomment -%}
          {%- if section.settings.enable_sorting -%}
            <div class="facets__sort">
              <label for="SortBy">{{ 'collection.sort_by' | t }}</label>
              <select id="SortBy" name="sort_by" class="facets__sort-select">
                {%- for option in collection.sort_options -%}
                  <option
                    value="{{ option.value }}"
                    {%- if option.value == collection.sort_by or option.value == collection.default_sort_by -%}selected{%- endif -%}
                  >{{ option.name }}</option>
                {%- endfor -%}
              </select>
            </div>
          {%- endif -%}
        </form>
      </facets-form>
    {%- endif -%}

    {%- comment -%} Active filters bar {%- endcomment -%}
    {%- if collection.filters.size > 0 -%}
      {%- assign has_active = false -%}
      {%- for filter in collection.filters -%}
        {%- if filter.active_values.size > 0 -%}{%- assign has_active = true -%}{%- endif -%}
      {%- endfor -%}
      {%- if has_active -%}
        <div class="active-facets">
          {%- for filter in collection.filters -%}
            {%- for value in filter.active_values -%}
              <a href="{{ value.url_to_remove }}" class="active-facets__chip">
                <span>{{ filter.label }}: {{ value.label }}</span>
                <span aria-hidden="true">×</span>
              </a>
            {%- endfor -%}
          {%- endfor -%}
          <a href="{{ collection.url }}" class="active-facets__clear">
            {{ 'collection.clear_all' | t }}
          </a>
        </div>
      {%- endif -%}
    {%- endif -%}

    {%- comment -%} Result count {%- endcomment -%}
    <p class="collection__count" aria-live="polite">
      {{ 'collection.showing_count_of_total' | t:
         shown: paginate.current_offset | plus: paginate.page_size | at_most: paginate.items,
         total: paginate.items }}
    </p>

    {%- comment -%} Grid {%- endcomment -%}
    {%- if collection.products.size > 0 -%}
      <ul class="product-grid" id="product-grid" role="list">
        {%- for product in collection.products -%}
          <li class="product-grid__item">
            {%- render 'product-card', product: product -%}
          </li>
        {%- endfor -%}
      </ul>
    {%- else -%}
      <div class="collection__empty">
        <p>{{ 'collection.no_products' | t }}</p>
        <a href="{{ collection.url }}" class="button">
          {{ 'collection.clear_all' | t }}
        </a>
      </div>
    {%- endif -%}

    {%- comment -%} Pagination {%- endcomment -%}
    {%- if paginate.pages > 1 -%}
      {%- render 'pagination', paginate: paginate -%}
    {%- endif -%}
  </section>
{%- endpaginate -%}

{% schema %}
{
  "name": "t:sections.main-collection-product-grid.name",
  "settings": [
    { "type": "checkbox", "id": "enable_filtering", "label": "t:sections.main-collection-product-grid.settings.enable_filtering.label", "default": true },
    { "type": "checkbox", "id": "enable_sorting", "label": "t:sections.main-collection-product-grid.settings.enable_sorting.label", "default": true },
    { "type": "range", "id": "products_per_page", "label": "t:sections.main-collection-product-grid.settings.products_per_page.label", "min": 8, "max": 48, "step": 4, "default": 24 },
    { "type": "select", "id": "columns_desktop", "label": "t:sections.main-collection-product-grid.settings.columns_desktop.label",
      "options": [
        { "value": "2", "label": "2" }, { "value": "3", "label": "3" },
        { "value": "4", "label": "4" }, { "value": "5", "label": "5" }
      ],
      "default": "4"
    }
  ],
  "blocks": [{ "type": "@app" }],
  "presets": [{ "name": "t:sections.main-collection-product-grid.presets.name" }],
  "enabled_on": { "templates": ["collection"] }
}
{% endschema %}
```

## The facet snippet — rendering each filter

```liquid
{%- comment -%} snippets/facet.liquid {%- endcomment -%}
{%- case filter.type -%}

  {%- when 'list' -%}
    <details class="facet" {% if filter.active_values.size > 0 %}open{% endif %}>
      <summary>
        {{ filter.label }}
        {%- if filter.active_values.size > 0 -%}
          <span class="facet__count">({{ filter.active_values.size }})</span>
        {%- endif -%}
      </summary>
      <ul class="facet__values">
        {%- for value in filter.values -%}
          <li>
            <label class="facet__option{% if value.count == 0 and value.active == false %} facet__option--disabled{% endif %}">
              <input
                type="checkbox"
                name="{{ value.param_name }}"
                value="{{ value.value }}"
                {% if value.active %}checked{% endif %}
                {% if value.count == 0 and value.active == false %}disabled{% endif %}
              >
              {%- if filter.presentation == 'swatch' and value.swatch -%}
                <span class="swatch" style="--swatch-color: {{ value.swatch.color }};">
                  {%- if value.swatch.image -%}
                    <img src="{{ value.swatch.image | image_url: width: 40 }}" alt="">
                  {%- endif -%}
                </span>
              {%- endif -%}
              <span class="facet__label">{{ value.label }}</span>
              <span class="facet__count">({{ value.count }})</span>
            </label>
          </li>
        {%- endfor -%}
      </ul>
    </details>

  {%- when 'price_range' -%}
    <details class="facet" {% if filter.min_value.value or filter.max_value.value %}open{% endif %}>
      <summary>{{ filter.label }}</summary>
      <div class="facet__price">
        <label>
          {{ 'collection.filters.from' | t }}
          <input
            type="number"
            name="{{ filter.min_value.param_name }}"
            value="{{ filter.min_value.value | money_without_currency }}"
            min="0"
            max="{{ filter.range_max | money_without_currency }}"
          >
        </label>
        <label>
          {{ 'collection.filters.to' | t }}
          <input
            type="number"
            name="{{ filter.max_value.param_name }}"
            value="{{ filter.max_value.value | money_without_currency }}"
            min="0"
            max="{{ filter.range_max | money_without_currency }}"
          >
        </label>
      </div>
    </details>

  {%- when 'boolean' -%}
    <label class="facet__boolean">
      <input
        type="checkbox"
        name="{{ filter.true_value.param_name }}"
        value="{{ filter.true_value.value }}"
        {% if filter.true_value.active %}checked{% endif %}
      >
      {{ filter.label }}
    </label>

{%- endcase -%}
```

Key things to notice:
- **`filter.type`** can be `list`, `price_range`, or `boolean`. Handle all
  three or you'll silently drop filters merchants configured.
- **`filter.presentation`** can be `text` (default), `swatch`, or `image`
  — render swatches and images visually when present.
- **Disabled state for zero-count values** — show them disabled, don't
  hide them. Hiding causes layout shift as the user filters.
- **`value.param_name` and `value.value`** are the form field name/value
  — let Shopify do URL construction; don't build query strings manually.
- **`value.url_to_remove`** is the URL with that value removed — use it
  for the active filters chip.

## The Web Component for AJAX filter updates

Without JS, the form submits and the page reloads — that works, but a
modern theme should swap the grid via the Section Rendering API:

```js
// assets/facets-form.js
class FacetsForm extends HTMLElement {
  connectedCallback() {
    this.form = this.querySelector('form');
    this.form.addEventListener('change', this.debounce(this.handleChange, 300));
  }

  handleChange = async () => {
    const formData = new FormData(this.form);
    const searchParams = new URLSearchParams(formData).toString();
    const url = `${window.location.pathname}?${searchParams}`;

    // Use the Section Rendering API
    const response = await fetch(`${url}&section_id=main-collection-product-grid`);
    const html = await response.text();
    const newContent = new DOMParser()
      .parseFromString(html, 'text/html')
      .getElementById('ProductGridContainer');

    document.getElementById('ProductGridContainer').replaceWith(newContent);

    // Update URL without reload
    window.history.replaceState({}, '', url);

    // Re-init child components on the new content
    document.dispatchEvent(new CustomEvent('facets:updated'));
  };

  debounce(fn, wait) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  }
}
customElements.define('facets-form', FacetsForm);
```

Note: this replaces the grid + the filter UI, since Shopify re-renders
the filter section with updated counts (because filtering products
changes which other facets/values are still applicable).

## Sorting

Sort options are exposed via `collection.sort_options`. Each has a
`name` (localized) and `value` (use as the `sort_by` form param):

Common values:
- `manual` (merchant ordering)
- `best-selling`
- `title-ascending`, `title-descending`
- `price-ascending`, `price-descending`
- `created-ascending`, `created-descending`

Don't hardcode these — render from `collection.sort_options`. Merchants
disable some in admin, and Shopify filters the list accordingly.

`collection.default_sort_by` is the merchant's chosen default; honor it
on first load (no sort_by in URL).

## Pagination

```liquid
{%- comment -%} snippets/pagination.liquid {%- endcomment -%}
<nav class="pagination" role="navigation" aria-label="{{ 'general.pagination' | t }}">
  <ul class="pagination__list">
    {%- if paginate.previous -%}
      <li><a href="{{ paginate.previous.url }}" rel="prev" aria-label="{{ 'general.previous' | t }}">‹</a></li>
    {%- endif -%}

    {%- for part in paginate.parts -%}
      {%- if part.is_link -%}
        <li><a href="{{ part.url }}">{{ part.title }}</a></li>
      {%- elsif part.title == paginate.current_page -%}
        <li><span aria-current="page">{{ part.title }}</span></li>
      {%- else -%}
        <li><span aria-hidden="true">{{ part.title }}</span></li>
      {%- endif -%}
    {%- endfor -%}

    {%- if paginate.next -%}
      <li><a href="{{ paginate.next.url }}" rel="next" aria-label="{{ 'general.next' | t }}">›</a></li>
    {%- endif -%}
  </ul>
</nav>
```

`paginate.parts` is a list of pagination items already structured by
Shopify (numbers, gaps, prev/next). Don't compute it yourself.

### Pagination size limit

Maximum `paginate by` is 50. For a "load more" pattern, fetch the next
page asynchronously and append:

```js
async function loadMore() {
  const nextUrl = document.querySelector('a[rel="next"]')?.href;
  if (!nextUrl) return;

  const response = await fetch(`${nextUrl}&section_id=main-collection-product-grid`);
  const html = await response.text();
  const doc = new DOMParser().parseFromString(html, 'text/html');

  const newItems = doc.querySelectorAll('#product-grid > li');
  document.getElementById('product-grid').append(...newItems);

  const newPagination = doc.querySelector('.pagination');
  document.querySelector('.pagination').replaceWith(newPagination);
}
```

Don't auto-paginate on scroll (infinite scroll) without a "Load more"
button — pure infinite scroll breaks pagination URL sharing, back-button
state, and keyboard accessibility. Hybrid is fine: a "Load more" button
that may auto-trigger on scroll.

## URL parameters — Shopify's filter URL scheme

Filter and sort state is encoded in the URL as query params. Examples:

```
?filter.v.option.color=Red&filter.v.option.size=M
?filter.p.product_type=Shirts
?filter.v.price.gte=10&filter.v.price.lte=50
?filter.p.m.custom.material=Cotton    (product metafield)
?filter.v.m.custom.fit=Slim           (variant metafield)
?sort_by=price-ascending
```

You don't construct these by hand — the form fields with the right
`name` attributes (from `value.param_name`) do it for you. Just don't
clobber them with custom URL logic.

## Collection list page (`/collections`)

The "list of collections" page uses `templates/list-collections.json`:

```json
{
  "sections": {
    "main": { "type": "main-list-collections" }
  },
  "order": ["main"]
}
```

```liquid
{%- comment -%} sections/main-list-collections.liquid {%- endcomment -%}
{%- paginate collections by 24 -%}
  <ul class="collection-list">
    {%- for collection in collections -%}
      {%- if collection.products.size > 0 or collection.handle == 'all' -%}
        <li>
          <a href="{{ collection.url }}">
            {{ collection.image | image_url: width: 600 | image_tag:
               loading: 'lazy',
               sizes: '(min-width: 750px) 33vw, 100vw',
               widths: '300, 600, 900',
               alt: collection.title | escape }}
            <h2>{{ collection.title }}</h2>
            <p>{{ collection.products_count }} {{ 'collection.products' | t }}</p>
          </a>
        </li>
      {%- endif -%}
    {%- endfor -%}
  </ul>
  {%- if paginate.pages > 1 -%}
    {%- render 'pagination', paginate: paginate -%}
  {%- endif -%}
{%- endpaginate -%}
```

The `if collection.products.size > 0` guard skips empty collections.
Skip `frontpage`-handle collections (merchant-curated home page) if your
site uses one.

## Performance

- **LCP is the first product card image.** Eager + high priority on
  the first card; lazy on the rest.
- **Use `paginate`, never `for` over `collection.products` without it.**
  Loops over all products are slow and memory-heavy on big collections.
- **Don't access `product.variants` in the grid** unless rendering
  variant options (color swatches, size). Each variant access has cost.
- **Filter counts are pre-computed** — don't recompute them in Liquid.
- **The grid is the most-rendered template after home.** Optimize
  the product card snippet ruthlessly.

## Common mistakes

- ❌ Hiding filter values with zero count (causes layout shift)
- ❌ Sort dropdown hardcoded with options (use `collection.sort_options`)
- ❌ Pagination missing `rel="prev"` and `rel="next"` (SEO)
- ❌ Filter URL parameters built manually instead of using `param_name`
- ❌ No empty state when filters return zero results
- ❌ Active filters not removable individually
- ❌ Filter form changes that submit but don't update without page reload
  (acceptable as a fallback, suboptimal as the default in a Theme Store
  theme)
- ❌ `@app` blocks not accepted on the product grid section
- ❌ Pure infinite scroll without a "Load more" button
- ❌ Hardcoded `paginate by` value instead of a merchant setting
- ❌ Showing the "no filter results" UI for an empty collection (those
  are different states)

## Before you finish

- [ ] Filter UI renders all filter types (list, price_range, boolean)
- [ ] Swatch and image filter presentations render correctly
- [ ] Filter state survives page reload (works without JS)
- [ ] AJAX filter update works (and re-initializes product cards)
- [ ] Sort dropdown uses `collection.sort_options`
- [ ] Pagination renders correctly with `paginate.parts`
- [ ] Active filters bar with individual remove + "clear all"
- [ ] Result count is announced via `aria-live`
- [ ] Empty state when filters return no results
- [ ] Empty state when collection itself is empty
- [ ] First card image: eager, fetchpriority high
- [ ] `templates/list-collections.json` and section exist
- [ ] Mobile filter UX (drawer or bottom sheet) works
- [ ] `validate_theme` clean

## References

- Storefront filtering: https://shopify.dev/docs/storefronts/themes/navigation-search/filtering/storefront-filtering
- Supporting filters: https://shopify.dev/docs/storefronts/themes/navigation-search/filtering/storefront-filtering/support-storefront-filtering
- `collection.filters`: https://shopify.dev/docs/api/liquid/objects/collection#collection-filters
- `paginate`: https://shopify.dev/docs/api/liquid/tags/paginate
- Section Rendering API: https://shopify.dev/docs/api/section-rendering
