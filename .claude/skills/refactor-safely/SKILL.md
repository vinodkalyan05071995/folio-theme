---
name: refactor-safely
description: "Plan and execute safe JavaScript refactors using graph dependency analysis — renames, dead-code detection, impact radius. Use before restructuring theme JS or custom elements. The graph indexes JavaScript only, so it cannot see Liquid callers: a JS rename may still break a .liquid template, so always Grep the Liquid files before applying."
---

## Refactor Safely (JavaScript only)

Use the knowledge graph to plan and execute refactoring with confidence.

> **Scope and a real hazard:** the graph indexes **JavaScript only**. A custom
> element renamed here is very likely referenced from `.liquid` markup
> (`<slider-component>`, attribute hooks like `[slide]`) that the graph cannot
> see. `refactor_tool` will report the JS sites and miss every Liquid one.
> **Always Grep `sections/`, `snippets/`, and `blocks/` for the old name before
> applying a rename**, and treat "dead code" verdicts as unproven until you've
> confirmed no Liquid template references them.

### Steps

1. Use `refactor_tool` with mode="suggest" for community-driven refactoring suggestions.
2. Use `refactor_tool` with mode="dead_code" to find unreferenced code.
3. For renames, use `refactor_tool` with mode="rename" to preview all affected locations.
4. Use `apply_refactor_tool` with the refactor_id to apply renames.
5. After changes, run `detect_changes` to verify the refactoring impact.

### Safety Checks

- Always preview before applying (rename mode gives you an edit list).
- Check `get_impact_radius` before major refactors.
- Use `get_affected_flows` to ensure no critical paths are broken.
- Run `find_large_functions` to identify decomposition targets.
