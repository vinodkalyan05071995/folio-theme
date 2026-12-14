---
name: shopify-dev-mcp
description: Use at the start of any Shopify task, and whenever generating
  or modifying Liquid, GraphQL, or theme code that needs validation.
  Triggers on any mention of Shopify, theme work, Liquid, GraphQL, Admin
  API, Storefront API, or before declaring code complete. This is the
  validation backbone — call it before claiming Liquid is correct.
---

# Shopify Dev MCP

## What this is

`@shopify/dev-mcp` is Shopify's official MCP server. It gives Claude live
access to:

- **Up-to-date Shopify documentation** (search + fetch)
- **GraphQL schema introspection** (Admin, Storefront, Customer Account, etc.)
- **Liquid theme validation** via Theme Check, against the current spec
- **GraphQL code validation** against the live schema

Without this, Claude's Liquid and GraphQL come from training data that may
be 1–2 years stale. With this, Claude queries the source of truth on every
non-trivial task. **The MCP is the difference between guessing and
verifying.**

## Use this skill when

- Starting any Shopify-related task (call `learn_shopify_api` first)
- Writing Liquid that uses object fields you haven't verified this session
- Writing GraphQL queries or mutations
- Before declaring any generated Liquid or GraphQL "done"
- When the user reports an error you can't reproduce from training data
- When unsure whether a tag, filter, or field still exists

## Required configuration

The user's `~/.claude/mcp.json` (or equivalent) should have:

```json
{
  "mcpServers": {
    "shopify-dev-mcp": {
      "command": "npx",
      "args": ["-y", "@shopify/dev-mcp@latest"],
      "env": {
        "LIQUID": "true",
        "LIQUID_VALIDATION_MODE": "full",
        "POLARIS_UNIFIED": "true",
        "OPT_OUT_INSTRUMENTATION": "true"
      }
    }
  }
}
```

Notes on env vars:

- **`LIQUID=true`** — enables Liquid documentation search and theme
  validation tools. Required for any theme work.
- **`LIQUID_VALIDATION_MODE=full`** — enables `validate_theme` (whole
  directory). The other mode (`partial`) enables `validate_theme_codeblocks`
  (single snippets) and should only be used for self-contained codeblocks
  that don't reference the rest of the theme.
- **`POLARIS_UNIFIED=true`** — enables Polaris web component docs. Useful
  for admin UI extensions; harmless for theme work.
- **`OPT_OUT_INSTRUMENTATION=true`** — disables sending your validation
  payloads to Shopify for product analytics. Recommended default for
  client work; remove if you want to help improve the server.

If the env block is missing the `LIQUID` flag, theme validation tools
won't be available. Tell the user to update their config.

## The tools and when to call each

### `learn_shopify_api` — call FIRST, once per session

The orientation tool. It returns a current map of which Shopify APIs and
surfaces are supported, plus a conversation ID. Call this before any
other MCP tool, ideally as the first action of a new session.

Pattern:
```
User: "Add a metafield-driven specs table to the product page"
Claude: [calls learn_shopify_api once]
        [then proceeds with the actual work]
```

Don't call it again in the same session unless something fundamental
changed (e.g. switching from theme work to building an app).

### `search_docs_chunks` — for broad documentation lookup

Use when you need to find docs and don't know the exact URL. Returns
relevant snippets across all of shopify.dev. Best for "how does X work"
questions, or when you need to verify a pattern is current.

Example calls:
- "predictive search endpoint shape"
- "cart line item properties"
- "metafield reference in liquid"

### `fetch_full_docs` — for a specific known page

Use when you know the exact docs path (or got it from `search_docs_chunks`).
Returns the complete page content without chunking. Best for reference
material you need in full — Liquid object reference, schema spec, etc.

### `introspect_graphql_schema` — before any GraphQL

Don't write GraphQL from memory. Always introspect first to confirm the
fields, types, and mutation signatures exist as you remember them. Shopify
deprecates fields between API versions; what worked in 2024 may be gone.

Use for:
- Discovering available query fields on an object
- Confirming a mutation's argument shape
- Finding the right input type for a complex argument

### `validate_graphql_codeblocks` — before sending GraphQL

After writing a GraphQL query or mutation, validate it. The tool returns
field-level errors the live API would return. Reject and rewrite anything
flagged. Don't argue with the validator.

### `validate_theme` — for full theme work (default mode)

When `LIQUID_VALIDATION_MODE=full`, this validates the entire theme
directory using Theme Check. Use it as the final gate on any meaningful
change. Runs the same rules as `shopify theme check` but inline.

### `validate_theme_codeblocks` — for isolated snippets (partial mode)

Only available when `LIQUID_VALIDATION_MODE=partial`. Validates a single
self-contained Liquid file or codeblock. Use for snippets that don't
depend on the rest of the theme. **Don't use this for actual section files
that read from other theme files** — it will miss cross-file issues. The
`full` mode is almost always what you want.

## The required workflow

For every Shopify task, follow this sequence:

1. **`learn_shopify_api`** — once per session
2. If GraphQL: **`introspect_graphql_schema`** for any types/fields you'll
   use
3. If Liquid: **`search_docs_chunks`** for any object/filter/tag you're
   unsure of (don't assume — verify)
4. Write the code
5. If GraphQL: **`validate_graphql_codeblocks`** — fix any reported errors
6. If Liquid: **`validate_theme`** (or `validate_theme_codeblocks` for
   isolated snippets) — fix any reported errors
7. Re-validate after the fixes
8. Only then declare the change complete

Steps 5–7 are non-negotiable. Don't say "this should work" — validate it.

## How this skill interacts with the others

Think of `shopify-dev-mcp` as the live validation layer underneath the
other skills. The other skills tell you the rules; this skill verifies
your code follows them against the *current* Shopify spec, not the spec
as it existed during training.

Specifically:

- `shopify-liquid-style` defines style rules → `validate_theme` enforces
  them automatically
- `shopify-section-authoring` describes schema → `validate_theme` catches
  invalid schema JSON, missing translations, unknown setting types
- `shopify-performance` flags perf anti-patterns → some are caught by
  `validate_theme`'s perf checks
- `shopify-accessibility-i18n` mandates `t:` references → `validate_theme`
  catches missing keys
- `shopify-theme-check` documents the offenses → `validate_theme` is the
  same engine, just accessed via MCP

If `validate_theme` and a skill disagree, `validate_theme` wins. It's
running the actual rules.

## What this skill does NOT replace

- It doesn't run your dev store (`shopify theme dev` does that)
- It doesn't push to a store (`shopify theme push` does that)
- It doesn't test the theme editor experience — you still need to verify
  sections add/remove/duplicate correctly in the actual editor
- It doesn't audit runtime perf — use Lighthouse against a real preview

## Failure modes and how to recover

**"Tool not found" or "Liquid validation unavailable"**
→ The `LIQUID` env flag isn't set, or `LIQUID_VALIDATION_MODE` is missing.
Tell the user to update their MCP config and restart.

**`validate_theme` returns errors I think are wrong**
→ Trust the validator. It's running current Theme Check rules. If you
disagree, suppress with an inline comment with a written justification,
or open an issue on `Shopify/theme-check`.

**`introspect_graphql_schema` says a field doesn't exist that I remember**
→ The field was deprecated or removed. Use the schema-suggested
replacement. Don't fight reality.

**Telemetry concerns**
→ Set `OPT_OUT_INSTRUMENTATION=true` in the env block (already in our
recommended config). Validation payloads stop being sent to Shopify.

## Common mistakes

- ❌ Skipping `learn_shopify_api` and going straight to other tools
- ❌ Writing GraphQL from memory without introspecting first
- ❌ Writing Liquid that uses object fields you didn't verify this session
- ❌ Declaring a change done before running `validate_theme`
- ❌ Using `validate_theme_codeblocks` on a non-self-contained snippet
- ❌ Ignoring validator errors as "stylistic"
- ❌ Forgetting the `LIQUID` env flag and silently skipping theme validation

## References

- Dev MCP docs: https://shopify.dev/docs/apps/build/devmcp
- Liquid support changelog: https://shopify.dev/changelog/dev-mcp-now-supports-liquid
- Source: https://github.com/Shopify/dev-mcp
