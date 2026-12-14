---
name: shopify-theme-check
description: Use after making changes to theme files, before committing, when
  debugging Liquid errors, or when CI fails. Triggers on "theme check",
  "lint", "linter", "validate", "shopify theme check", offense errors, or
  "ran the check." This skill covers the local CLI; for in-Claude
  validation prefer the shopify-dev-mcp skill's validate_theme tool.
---

# Shopify Theme Check (CLI)

## Use this skill when

- Running validation via the CLI (CI, pre-commit hooks)
- About to commit
- The user reports an error you can't reproduce
- CI is red
- Reviewing existing code for quality
- The MCP `validate_theme` tool isn't available

Theme Check is Shopify's official linter. It catches Liquid/JSON syntax,
deprecated patterns, performance footguns, and missing translations. The
**`shopify-dev-mcp`** skill exposes the same engine via the
`validate_theme` MCP tool, which is the preferred path during code
generation. This skill covers the CLI workflow used in CI and pre-commit.

## Running it

Theme Check ships with the Shopify CLI. From the theme root:

```bash
shopify theme check                          # default severity
shopify theme check --fail-level error       # error only (CI minimum)
shopify theme check --fail-level suggestion  # +suggestions (stricter)
shopify theme check --fail-level style       # +style (strictest)
```

For CI: use `--fail-level error` at minimum; `--fail-level suggestion`
for higher-quality bars. Theme Store-bound themes should target
`suggestion` clean and have an explicit list of justified `style`
warnings.

## Configuration

Create `.theme-check.yml` at the theme root:

```yaml
# .theme-check.yml
TemplateLength:
  max_length: 300

LiquidTag:
  severity: suggestion

# Disable a check you've explicitly justified
UndefinedObject:
  ignore:
    - "snippets/some-special-snippet.liquid"
```

You can also disable checks inline with comments:

```liquid
{% # theme-check-disable UnusedAssign %}
{% assign x = 1 %}
{% # theme-check-enable UnusedAssign %}
```

Use inline disables sparingly and always with a comment explaining why.

## Categories of offense and how to fix them

### Liquid syntax errors

These break the page. Always fix.

```
LiquidSyntaxError: tag 'if' not closed
```

→ Find the unclosed `{% if %}` / `{% for %}` / `{% capture %}`. Common
cause: copy-paste with stray `{% else %}` or missing `{% endif %}`.

### JSON syntax errors

Schema blocks and JSON templates must be valid JSON. Trailing commas in
the wrong place, unquoted keys, single quotes — all errors.

```
JSONSyntaxError: Unexpected token
```

→ Pretty-print the JSON. The position usually points near the issue.
Note: schema blocks DO support comments and trailing commas (a Shopify
extension), but JSON templates and `settings_data.json` do not.

### Deprecated tags/filters

```
DeprecateLazysizes: lazysizes is deprecated, use loading="lazy"
DeprecatedFilter: img_url is deprecated, use image_url
DeprecatedTag: include is deprecated, use render
```

→ Always migrate. Don't suppress these.

### Undefined objects

```
UndefinedObject: 'foo' is not a defined object
```

Usually means a typo (`{{ product.tilte }}`) or accessing an object in a
context where it doesn't exist (`{{ product }}` in a template that isn't
a product template).

→ Fix the typo or wrap in a check: `{% if product %}...{% endif %}`.

### Missing templates / snippets / sections

```
MissingTemplate: 'sections/foo' is not found
```

→ Either create the file, or remove the `{% render 'foo' %}` /
`{% section 'foo' %}` reference.

### Translation key missing

```
TranslationKeyExists: 'cart.foo' does not exist in en.default.json
```

→ Add the key to `en.default.json`, or use the correct existing key.

### Unused assigns / snippets

```
UnusedAssign: 'x' is assigned but never used
UnusedSnippet: snippets/foo.liquid is not used
```

→ Delete. Dead code is a maintenance tax.

### Parser-blocking JS

```
ParserBlockingScript: script tag is parser-blocking
```

→ Add `defer` or `type="module"`.

### Asset URL filters

```
AssetUrlFilters: <link>/<img>/<script> not using asset_url
```

→ Wrap the path with `{{ 'file.css' | asset_url }}`.

### Image dimensions

```
ImgWidthAndHeight: img tag is missing width and/or height
```

→ Either add the attributes, or use `image_tag` filter which sets them.

### Excessive nesting

```
NestedSnippet: snippet is nested too deeply
```

→ Restructure. Generally don't nest snippets more than 3 deep.

### Template length

```
TemplateLength: template exceeds 300 lines
```

→ Extract snippets. Long sections are hard to review and slow to render.

### Multiple Liquid tags

```
LiquidTag: prefer {% liquid %} over multiple {% %} tags
```

→ Combine sequential assigns/captures into one `{% liquid %}` block.

## When Theme Check disagrees with you

Cases where suppressing might be valid:

- A `style` severity offense that conflicts with a chosen team style
  (e.g. you prefer `if not x` over `unless x` in some contexts)
- A check that flags a Shopify-platform pattern that's working as
  intended (rare)
- An intentionally unused snippet kept for a feature flag

In all cases: add an inline `{% # theme-check-disable RuleName %}` comment
with a brief explanation, or document the exception in `.theme-check.yml`.

## The right workflow

After every meaningful change:

1. Save files
2. Run `shopify theme check --fail-level suggestion`
3. Resolve every offense (don't move on with red output)
4. Re-run to confirm clean
5. Commit

Before submission:

1. `shopify theme check --fail-level style` — review everything
2. For each remaining `style` offense, either fix or add it to the
   config as a documented exception
3. CI runs `--fail-level error` as a minimum gate
4. Repeat for every page template

## Common patterns this skill enforces (cross-reference)

These are the same rules the other skills describe — Theme Check is how
you verify them automatically:

- Liquid style → `shopify-liquid-style`
- Deprecated filters/tags → `shopify-liquid-style`
- Image attributes → `shopify-performance`
- Translation keys → `shopify-accessibility-i18n`
- Parser-blocking JS → `shopify-performance`
- Asset URLs → `shopify-performance`

## Common mistakes

- ❌ Treating Theme Check output as advisory ("I'll fix it later")
- ❌ Suppressing checks instead of fixing them
- ❌ Running with `--fail-level style` and ignoring suggestions
- ❌ Not wiring it into CI
- ❌ Forgetting that schema blocks support comments but JSON files don't

## Before you finish

- [ ] `shopify theme check --fail-level suggestion` is clean
- [ ] Any inline disables have an explanatory comment
- [ ] No deprecated tags or filters remain

## References

- Theme Check: https://shopify.dev/docs/storefronts/themes/tools/theme-check
- Available checks: https://shopify.dev/docs/storefronts/themes/tools/theme-check/checks
- Source: https://github.com/Shopify/theme-check
