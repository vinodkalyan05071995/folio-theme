---
name: shopify-search
description: Use when working on search functionality — predictive search
  (the dropdown), the full search results page (templates/search.json),
  search input UI, no-results states, or search filtering. Triggers on
  "search", "predictive search", "search results", "search.json",
  "search suggest", "autocomplete", "type-ahead", "search bar",
  "search drawer".
---

# Shopify Search

## Use this skill when

- Building or editing the search input (in header, drawer, or modal)
- Implementing predictive search (the dropdown of suggestions as you type)
- Working on `templates/search.json` and the full results section
- Adding filters to search results (uses the same filter system as
  collections)
- Building the no-results / "did you mean" state
- Reviewing search for Theme Store compliance

Shopify has two distinct search surfaces, both of which the theme must
build:

1. **Predictive search** — instant dropdown of suggestions while typing
2. **Full search results page** — `/search?q=…` with filters and pagination

Each uses a different API and different patterns. Build both.

## Predictive search — the dropdown

### Two endpoints, two patterns

- **`/search/suggest.json`** — returns JSON results
- **`/search/suggest`** — returns rendered HTML from a Liquid section

**Prefer the HTML endpoint** for theme work. It lets you render markup
with Liquid (consistent styling, no client-side templating), and it's
the pattern Shopify's own themes use.

### The Liquid section that renders results

Create `sections/predictive-search.liquid`:

```liquid
{%- comment -%} sections/predictive-search.liquid {%- endcomment -%}
{%- if predictive_search.performed -%}

  {%- comment -%} Query suggestions {%- endcomment -%}
  {%- if predictive_search.resources.queries.size > 0 -%}
    <h2 class="predictive-search__heading">{{ 'search.predictive.suggestions' | t }}</h2>
    <ul role="listbox" id="predictive-queries">
      {%- for query in predictive_search.resources.queries -%}
        <li role="option">
          <a href="{{ routes.search_url }}?q={{ query.text | url_encode }}&options[prefix]=last">
            {{ query.styled_text }}
          </a>
        </li>
      {%- endfor -%}
    </ul>
  {%- endif -%}

  {%- comment -%} Product results {%- endcomment -%}
  {%- if predictive_search.resources.products.size > 0 -%}
    <h2 class="predictive-search__heading">{{ 'search.predictive.products' | t }}</h2>
    <ul role="listbox" id="predictive-products">
      {%- for product in predictive_search.resources.products -%}
        <li role="option">
          <a href="{{ product.url }}" class="predictive-search__product">
            {{ product.featured_image | image_url: width: 80 | image_tag:
               loading: 'lazy',
               widths: '40, 80, 160',
               sizes: '40px',
               alt: product.featured_image.alt | default: product.title | escape }}
            <div>
              <p class="predictive-search__title">{{ product.title | escape }}</p>
              <p class="predictive-search__price">{{ product.price | money }}</p>
            </div>
          </a>
        </li>
      {%- endfor -%}
    </ul>
  {%- endif -%}

  {%- comment -%} Collection results {%- endcomment -%}
  {%- if predictive_search.resources.collections.size > 0 -%}
    <h2 class="predictive-search__heading">{{ 'search.predictive.collections' | t }}</h2>
    <ul>
      {%- for collection in predictive_search.resources.collections -%}
        <li><a href="{{ collection.url }}">{{ collection.title }}</a></li>
      {%- endfor -%}
    </ul>
  {%- endif -%}

  {%- comment -%} Article and page results {%- endcomment -%}
  {%- if predictive_search.resources.articles.size > 0 -%}
    <h2 class="predictive-search__heading">{{ 'search.predictive.articles' | t }}</h2>
    <ul>
      {%- for article in predictive_search.resources.articles -%}
        <li><a href="{{ article.url }}">{{ article.title }}</a></li>
      {%- endfor -%}
    </ul>
  {%- endif -%}

  {%- if predictive_search.resources.pages.size > 0 -%}
    <h2 class="predictive-search__heading">{{ 'search.predictive.pages' | t }}</h2>
    <ul>
      {%- for page in predictive_search.resources.pages -%}
        <li><a href="{{ page.url }}">{{ page.title }}</a></li>
      {%- endfor -%}
    </ul>
  {%- endif -%}

  {%- comment -%} View all results link {%- endcomment -%}
  {%- assign total = predictive_search.resources.products.size
        | plus: predictive_search.resources.collections.size
        | plus: predictive_search.resources.articles.size
        | plus: predictive_search.resources.pages.size -%}

  {%- if total > 0 -%}
    <a href="{{ routes.search_url }}?q={{ predictive_search.terms | url_encode }}&options[prefix]=last" class="predictive-search__view-all">
      {{ 'search.predictive.view_all_html' | t: count: total }}
    </a>
  {%- elsif predictive_search.terms != blank -%}
    <p class="predictive-search__empty">
      {{ 'search.predictive.no_results_html' | t: terms: predictive_search.terms | escape }}
    </p>
  {%- endif -%}

{%- endif -%}

{% schema %}
{
  "name": "Predictive search",
  "settings": []
}
{% endschema %}
```

Critical fields:
- **`predictive_search.performed`** — true if the request was a predictive
  search request (vs. the section being rendered in another context)
- **`predictive_search.resources.queries`** — query suggestion strings
- **`predictive_search.resources.products`** — full product objects
- **`predictive_search.resources.collections`**, `articles`, `pages`
- **`predictive_search.terms`** — the user's input

**`query.styled_text`** is the suggestion with the matched portion wrapped
in `<mark>` for highlighting. Use it, not `query.text`, in the link
label.

### The search input + Web Component

```liquid
{%- comment -%} snippets/predictive-search.liquid {%- endcomment -%}
<predictive-search class="predictive-search" data-loading-text="{{ 'search.loading' | t }}">
  <form action="{{ routes.search_url }}" method="get" role="search">
    <input
      type="search"
      name="q"
      role="combobox"
      aria-expanded="false"
      aria-controls="predictive-search-results"
      aria-autocomplete="list"
      autocomplete="off"
      autocorrect="off"
      autocapitalize="off"
      spellcheck="false"
      placeholder="{{ 'search.placeholder' | t }}"
      aria-label="{{ 'search.label' | t }}"
    >
    <input type="hidden" name="options[prefix]" value="last">
    <button type="submit" aria-label="{{ 'search.submit' | t }}">
      {%- render 'icon-search' -%}
    </button>
  </form>

  <div id="predictive-search-results" tabindex="-1" hidden>
    {%- comment -%} Populated by JS {%- endcomment -%}
  </div>
</predictive-search>
```

```js
// assets/predictive-search.js
class PredictiveSearch extends HTMLElement {
  connectedCallback() {
    this.input = this.querySelector('input[type="search"]');
    this.results = this.querySelector('#predictive-search-results');
    this.input.addEventListener('input', this.debounce(this.handleInput, 200));
    this.addEventListener('focusout', this.handleFocusOut);
    document.addEventListener('keydown', this.handleKeydown);
  }

  handleInput = async () => {
    const q = this.input.value.trim();
    if (q.length < 2) {
      this.close();
      return;
    }

    const url = `${routes.predictive_search_url}?q=${encodeURIComponent(q)}&section_id=predictive-search&resources[limit]=4&resources[options][unavailable_products]=hide`;

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(response.status);
      const text = await response.text();
      const resultsHTML = new DOMParser()
        .parseFromString(text, 'text/html')
        .getElementById('shopify-section-predictive-search')?.innerHTML || '';

      this.results.innerHTML = resultsHTML;
      this.open();
    } catch (err) {
      this.close();
    }
  };

  open = () => {
    this.results.hidden = false;
    this.input.setAttribute('aria-expanded', 'true');
  };

  close = () => {
    this.results.hidden = true;
    this.input.setAttribute('aria-expanded', 'false');
  };

  handleFocusOut = (e) => {
    if (!this.contains(e.relatedTarget)) this.close();
  };

  handleKeydown = (e) => {
    if (e.key === 'Escape' && !this.results.hidden) {
      this.close();
      this.input.focus();
    }
    // Arrow key navigation through results — left as exercise
  };

  debounce(fn, wait) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  }
}
customElements.define('predictive-search', PredictiveSearch);
```

Notes:
- **`section_id=predictive-search`** tells Shopify which section to render
  the response with (your `sections/predictive-search.liquid`).
- **`resources[limit]=4`** limits results per type. Default is 10
  combined across all types — predictive search is purposefully limited.
- **`resources[options][unavailable_products]=hide`** hides sold-out
  products from suggestions. Almost always what you want.
- **`options[prefix]=last`** affects how partial words are matched. Use
  `last` for typical type-ahead behavior. The hidden input on the form
  carries this into the full search results page.

### Predictive search limitations to know

- **Supported in specific languages only.** Check
  `<script id="shopify-features">` for the `predictiveSearch` boolean
  before initializing. In unsupported languages, fall back to a static
  search input that just submits to the results page.
- **Available on Basic plan and up** — but theme should handle the
  unsupported case gracefully (just don't show suggestions).
- **Throttled.** 429 responses include a `Retry-After` header. Back off.
- **Typo tolerance is 1 character.**
- **Partial word matching** depends on the `prefix` option.

## Full search results page

```json
// templates/search.json
{
  "sections": {
    "header": { "type": "main-search-header" },
    "results": { "type": "main-search" }
  },
  "order": ["header", "results"]
}
```

`main-search` is structurally very similar to the collection product
grid section — same filters, same sort, same pagination, same product
cards. Share the snippet.

```liquid
{%- comment -%} sections/main-search.liquid {%- endcomment -%}
<section class="search-results">
  {%- if search.performed -%}

    <header class="search-results__header">
      <h1>
        {%- if search.results_count > 0 -%}
          {{ 'search.results_with_count_html' | t: count: search.results_count, terms: search.terms | escape }}
        {%- else -%}
          {{ 'search.no_results_html' | t: terms: search.terms | escape }}
        {%- endif -%}
      </h1>
    </header>

    {%- if search.results_count > 0 -%}

      {%- paginate search.results by section.settings.results_per_page -%}

        {%- comment -%} Filters and sort — same structure as collection {%- endcomment -%}
        {%- if section.settings.enable_filtering or section.settings.enable_sorting -%}
          <facets-form>
            <form id="FacetFiltersForm" class="facets">
              <input type="hidden" name="q" value="{{ search.terms | escape }}">
              <input type="hidden" name="options[prefix]" value="last">

              {%- if section.settings.enable_filtering -%}
                <fieldset class="facets__list">
                  <legend class="visually-hidden">{{ 'collection.filters' | t }}</legend>
                  {%- for filter in search.filters -%}
                    {%- render 'facet', filter: filter -%}
                  {%- endfor -%}
                </fieldset>
              {%- endif -%}

              {%- if section.settings.enable_sorting -%}
                <div class="facets__sort">
                  <label for="SortBy">{{ 'collection.sort_by' | t }}</label>
                  <select id="SortBy" name="sort_by">
                    {%- for option in search.sort_options -%}
                      <option value="{{ option.value }}" {% if option.value == search.sort_by %}selected{% endif %}>
                        {{ option.name }}
                      </option>
                    {%- endfor -%}
                  </select>
                </div>
              {%- endif -%}
            </form>
          </facets-form>
        {%- endif -%}

        {%- comment -%} Results grid — search returns mixed resource types {%- endcomment -%}
        <ul class="search-results__list">
          {%- for item in search.results -%}
            <li>
              {%- case item.object_type -%}
                {%- when 'product' -%}
                  {%- render 'product-card', product: item -%}
                {%- when 'article' -%}
                  {%- render 'article-card', article: item -%}
                {%- when 'page' -%}
                  <a href="{{ item.url }}" class="search-results__page">
                    <h2>{{ item.title }}</h2>
                    {%- if item.content -%}
                      <p>{{ item.content | strip_html | truncatewords: 30 }}</p>
                    {%- endif -%}
                  </a>
              {%- endcase -%}
            </li>
          {%- endfor -%}
        </ul>

        {%- if paginate.pages > 1 -%}
          {%- render 'pagination', paginate: paginate -%}
        {%- endif -%}

      {%- endpaginate -%}

    {%- else -%}
      {%- comment -%} No results state {%- endcomment -%}
      <div class="search-results__empty">
        <p>{{ 'search.no_results_suggestions' | t }}</p>
        <ul>
          <li>{{ 'search.try_different_keywords' | t }}</li>
          <li>{{ 'search.try_general_terms' | t }}</li>
          <li>{{ 'search.check_spelling' | t }}</li>
        </ul>

        {%- comment -%} Popular collections / featured products as recovery {%- endcomment -%}
        <h2>{{ 'search.popular_collections' | t }}</h2>
        {%- comment -%} render featured collections or products {%- endcomment -%}
      </div>
    {%- endif -%}

  {%- else -%}
    {%- comment -%} Empty state when no search has been performed (direct visit to /search) {%- endcomment -%}
    <div class="search-results__landing">
      <form action="{{ routes.search_url }}" method="get" role="search">
        <input type="search" name="q" placeholder="{{ 'search.placeholder' | t }}" autofocus>
        <button type="submit">{{ 'search.submit' | t }}</button>
      </form>
    </div>
  {%- endif -%}
</section>

{% schema %}
{
  "name": "t:sections.main-search.name",
  "settings": [
    { "type": "checkbox", "id": "enable_filtering", "label": "t:sections.main-search.settings.enable_filtering.label", "default": true },
    { "type": "checkbox", "id": "enable_sorting", "label": "t:sections.main-search.settings.enable_sorting.label", "default": true },
    { "type": "range", "id": "results_per_page", "min": 8, "max": 48, "step": 4, "default": 24, "label": "t:sections.main-search.settings.results_per_page.label" }
  ],
  "blocks": [{ "type": "@app" }],
  "presets": [{ "name": "t:sections.main-search.presets.name" }],
  "enabled_on": { "templates": ["search"] }
}
{% endschema %}
```

### Key search-specific things

- **`search.results` is mixed-type.** Products, articles, and pages all
  come back. Use `item.object_type` to dispatch render.
- **`search.terms`** is the query string. Always escape it.
- **`search.filters` works the same as `collection.filters`.** Reuse the
  `facet.liquid` snippet.
- **Hidden inputs for `q` and `options[prefix]`** in the filter form,
  or filtering loses the original search query.
- **`search.performed`** distinguishes "no search has happened" from
  "search ran and found nothing." These are different empty states.
- **`search.sort_options`** for sort. Defaults to `relevance`.

### Searchable types

By default search returns products, articles, and pages. You can narrow:

```
/search?q=shirt&type=product
/search?q=guide&type=article,page
```

The Search & Discovery app lets merchants change defaults. Don't
hardcode `type` in the search form unless you mean to override.

## Search form in the header

Most themes put search in the header as either:
- An inline search bar (always visible)
- A modal/drawer triggered by an icon

For mobile and most desktop layouts, the drawer pattern is preferred.
Build it with `<search-drawer>` (Custom Element) and the predictive
search snippet inside.

## Common mistakes

- ❌ Building predictive search with the JSON endpoint instead of the
  HTML endpoint (works, but means re-templating in JS)
- ❌ Forgetting `predictive_search.performed` guard — section renders
  even when not in a search context
- ❌ Using `query.text` instead of `query.styled_text` for suggestions
  (loses the bold highlighting)
- ❌ Forgetting hidden `q` input on the filter form (filters lose the
  query)
- ❌ No empty state with recovery (popular searches, featured products,
  link to all products)
- ❌ Search results page that only handles products (forgetting articles
  and pages)
- ❌ `<input type="text">` instead of `<input type="search">` (no
  keyboard "search" button, no clear "×")
- ❌ Missing `role="combobox"` and `aria-expanded` on predictive input
- ❌ Missing `autocorrect="off"` / `autocapitalize="off"` on the search
  input (mobile keyboards add unwanted corrections)
- ❌ Not debouncing predictive search input (hammers the API)
- ❌ Not gracefully handling 429 throttle responses
- ❌ Not checking `Shopify.features.predictiveSearch` before initializing

## Before you finish

- [ ] Predictive search dropdown opens on type
- [ ] Predictive search closes on Escape, click-outside, focusout
- [ ] Keyboard navigation through results (arrow keys, Enter)
- [ ] Predictive search debounced (200–300ms)
- [ ] Predictive search handles 429 with backoff
- [ ] Predictive search shows nothing in unsupported languages
- [ ] Predictive search shows "no results" state
- [ ] Full results page handles `q=` param
- [ ] Full results page handles empty `q=` (landing)
- [ ] Full results page handles "no results found"
- [ ] Filters work on results page (with `q` preserved)
- [ ] Sort works on results page
- [ ] Mixed result types render (product, article, page)
- [ ] Pagination works on results
- [ ] All ARIA attributes correct (combobox, listbox, option)
- [ ] `validate_theme` clean

## References

- Predictive Search API: https://shopify.dev/docs/api/ajax/reference/predictive-search
- Add predictive search to your theme: https://shopify.dev/docs/storefronts/themes/navigation-search/search/predictive-search
- `search` object: https://shopify.dev/docs/api/liquid/objects/search
- `predictive_search` object: https://shopify.dev/docs/api/liquid/objects/predictive_search
- Section Rendering API: https://shopify.dev/docs/api/section-rendering
