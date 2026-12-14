---
name: explore-codebase
description: "Navigate and understand the theme's JavaScript (assets/*.js) using the code-review-graph knowledge graph. Use when tracing custom elements, custom elements, or JS call chains. The graph indexes JavaScript only — for Liquid, CSS, JSON, or locale files, use Grep instead."
---

## Explore Codebase (JavaScript only)

Use the code-review-graph MCP tools to explore the theme's JavaScript.

> **Scope:** the graph is built with Tree-sitter and indexes **JavaScript only**
> (`assets/*.js` — ~60 files). The ~210 `.liquid` files in `sections/`,
> `snippets/`, `blocks/`, and `templates/`, plus all CSS/JSON/locale files, are
> **not in the graph**. Searching for them returns zero results. For those, use
> Grep — it is the correct tool, not a fallback.

### Steps

1. Run `list_graph_stats` to see overall codebase metrics.
2. Run `get_architecture_overview` for high-level community structure.
3. Use `list_communities` to find major modules, then `get_community` for details.
4. Use `semantic_search_nodes` to find specific functions or classes.
5. Use `query_graph` with patterns like `callers_of`, `callees_of`, `imports_of` to trace relationships.
6. Use `list_flows` and `get_flow` to understand execution paths.

### Tips

- Start broad (stats, architecture) then narrow down to specific areas.
- Use `children_of` on a file to see all its functions and classes.
- Use `find_large_functions` to identify complex code.
