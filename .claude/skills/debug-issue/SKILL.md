---
name: debug-issue
description: "Systematically debug JavaScript issues using graph-powered call-chain tracing. Use when a theme custom element, event, or JS interaction misbehaves. The graph indexes JavaScript only — for bugs in Liquid, CSS, or schema, use Grep and the browser tools instead."
---

## Debug Issue (JavaScript only)

Use the knowledge graph to trace and debug issues in the theme's JavaScript.

> **Scope:** the graph indexes **JavaScript only**. If the bug is in Liquid,
> CSS, schema, or locales, skip the graph — use Grep to locate the code and the
> browser tools to observe the failure.

### Steps

1. Use `semantic_search_nodes` to find code related to the issue.
2. Use `query_graph` with `callers_of` and `callees_of` to trace call chains.
3. Use `get_flow` to see full execution paths through suspected areas.
4. Run `detect_changes` to check if recent changes caused the issue.
5. Use `get_impact_radius` on suspected files to see what else is affected.

### Tips

- Check both callers and callees to understand the full context.
- Look at affected flows to find the entry point that triggers the bug.
- Recent changes are the most common source of new issues.
