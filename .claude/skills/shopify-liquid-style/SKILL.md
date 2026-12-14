---
name: shopify-liquid-style
description: Use when writing or editing any Liquid code in a Shopify theme.
  Triggers on .liquid file edits, mentions of "Liquid", "schema", filters,
  tags, control flow, or any time output formatting matters. Load early —
  these rules apply to nearly all theme code.
---

# Shopify Liquid Style

## Use this skill when

- Writing any Liquid in a `.liquid` file
- Reviewing existing Liquid for style consistency
- Resolving Theme Check style/suggestion offenses
- Deciding between `if`/`unless`, `assign`/`capture`, single/multiple `{% %}`

These rules come from Shopify's internal Liquid style guide and Theme
Check defaults. They are the difference between code that passes review
on the first try and code that doesn't.

## Whitespace

- **One space inside delimiters:** `{{ product.title }}`, `{% if x %}` —
  never `{{product.title}}` or `{%if x%}`.
- **Spaces around filter pipes:** `{{ name | upcase | escape }}`, never
  `{{ name|upcase|escape }}`.
- **Spaces around the assignment `=`:** `{% assign x = 1 %}`, never
  `{% assign x=1 %}`.
- **No spaces after `[` or before `]`:** `array[0]`, not `array[ 0 ]`.
- **End every Liquid template file with a single trailing newline.**

## Quoting

- **Single quotes for string literals** in Liquid: `{% assign x = 'hi' %}`,
  `{{ 'cart.add' | t }}`. Use double quotes only when the string itself
  contains a single quote.
- In HTML attributes, use double quotes as normal: `<a href="{{ url }}">`.
- In JSON schema blocks, use double quotes (JSON requires it).

## Conditionals

- **Never use parentheses in conditions** — Liquid silently ignores them:
  ```liquid
  {% if (a and b) %}  {# WRONG — parens are dropped #}
  {% if a and b %}    {# correct #}
  ```
- **Never use `||` or `&&`** — Liquid silently ignores everything after
  them. Use `or` / `and`:
  ```liquid
  {% if a || b %}  {# WRONG — drops "|| b" #}
  {% if a or b %}  {# correct #}
  ```
- **Don't use filters in `if`/`unless` conditions.** Assign first:
  ```liquid
  {% if title | downcase == 'sale' %}        {# WRONG #}
  {% assign t = title | downcase %}          {# correct #}
  {% if t == 'sale' %}
  ```
- **Prefer `unless` over `if not`** for simple negative checks. Don't use
  `unless ... else` unless the first branch is the main content and the
  else is the fallback.
  ```liquid
  {% unless settings.tagline == blank %}{{ settings.tagline }}{% endunless %}
  ```

## Multi-statement Liquid

When you have 3+ Liquid statements in a row, use the `{% liquid %}` block
instead of stacking tags:

```liquid
{# Bad #}
{% assign price = product.price %}
{% assign compare = product.compare_at_price %}
{% if compare > price %}
  {% assign on_sale = true %}
{% endif %}

{# Good #}
{% liquid
  assign price = product.price
  assign compare_at_price = product.compare_at_price
  assign on_sale = false
  if compare_at_price > price
    assign on_sale = true
  endif
%}
```

Inside `{% liquid %}` you omit the `{% %}` per line — it's one block of
Liquid instructions.

## Indentation

- **Indent after `if`, `unless`, `case`/`when`, `for`, `capture`, and
  comments** — even when it produces extra HTML whitespace. Readability
  beats output minification (which doesn't matter; Shopify gzips).
- 2 spaces per level. No tabs.
- Indent the *contents* of `{% comment %} ... {% endcomment %}` blocks
  by 2 spaces.

## Whitespace control: `-` carefully

`{%-`, `-%}`, `{{-`, `-}}` strip surrounding whitespace from the output.

- Use in lists/loops where extra whitespace breaks layout:
  ```liquid
  <ul>
    {%- for item in list -%}
      <li>{{ item }}</li>
    {%- endfor -%}
  </ul>
  ```
- Don't use them globally as a style — they make code harder to read.

## Variables

- **`assign` for single values:** `{% assign x = 'hi' %}`
- **`capture` for multi-line strings/markup:**
  ```liquid
  {% capture msg %}
    Hello, {{ customer.first_name }}.
  {% endcapture %}
  ```
- Reuse variables instead of recomputing the same expression.
- **No unused `assign`s** — Theme Check flags these.

## Loops

- **Avoid nesting `for` loops more than 2 levels deep.** If you need
  more, extract a snippet.
- **Use `limit` and `offset`** when iterating large collections — looping
  all products is a perf disaster.
- **Use `forloop.first`, `forloop.last`, `forloop.index`** instead of
  manual counters.
- **Don't access `all_products`, `collections`, etc. inside loops** if
  you can avoid it — each access is an API call.

## Rendering snippets

- **`{% render 'name', arg: value %}`** is the only modern way. Don't use
  `include` — deprecated.
- Pass everything the snippet needs explicitly. Snippets have their own
  scope.
- For looping in a render: `{% render 'card' for products as product %}`.

## Output safety

- **Escape user/merchant text:** `{{ section.settings.heading | escape }}`.
  Required for any `text` setting. Not needed for `richtext` settings
  (already safe).
- **Never trust `customer`-derived input** in unescaped contexts.
- **JSON-escape for inline JS:** `{{ value | json }}` — never build JSON
  by concatenating strings in Liquid.

## Comments

- **`{% comment %}...{% endcomment %}`** for explanatory comments.
- **`{% # short comment %}`** (single-line comment syntax) is allowed and
  shorter for one-liners.
- Comments are stripped from output, so don't worry about size.

## Naming

- **Setting IDs:** `snake_case` (`heading_size`, not `HeadingSize` or
  `heading-size`).
- **CSS classes:** `kebab-case`, prefixed by component (BEM-style works
  well: `product-card__title--featured`).
- **Snippet/section/block filenames:** `kebab-case.liquid`.
- **Locale keys:** dotted snake_case (`sections.hero.settings.heading.label`).

## Filters worth knowing

| Filter | Purpose |
|---|---|
| `t` | Translate locale key |
| `escape` | HTML-escape a string |
| `json` | Convert to JSON literal |
| `money`, `money_with_currency`, `money_without_trailing_zeros` | Format prices |
| `asset_url` | Resolve asset filename to CDN URL |
| `image_url`, `image_tag` | Generate responsive image markup (see performance skill) |
| `stylesheet_tag`, `script_tag` | Generate `<link>`/`<script>` tags |
| `default` | Fallback value if input is blank/nil |
| `where`, `where_exp` | Filter arrays |
| `map` | Pluck a field from an array of objects |
| `payment_button` | Render dynamic checkout buttons |

## Deprecated — never use

- `{% include %}` → use `{% render %}`
- `img_url` → use `image_url`
- `img_tag` → use `image_tag`
- `font_modify` without `font_face` — verify replacement in current docs

## Common mistakes

- ❌ `{%if x%}` (missing spaces)
- ❌ `{% if a || b %}` (use `or`)
- ❌ `{% if (a and b) %}` (parens are ignored)
- ❌ `{% if title | downcase == 'x' %}` (filter in condition)
- ❌ `{% include 'foo' %}` (deprecated)
- ❌ Stacking 5+ `{% assign %}` tags instead of `{% liquid %}`
- ❌ Unescaped `{{ section.settings.text }}` (XSS surface)
- ❌ Looping `collections.all.products` (slow + paginated wrong)

## References

- Liquid reference: https://shopify.dev/docs/api/liquid
- Theme Check rules: https://shopify.dev/docs/storefronts/themes/tools/theme-check/checks
