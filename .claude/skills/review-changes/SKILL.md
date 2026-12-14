---
name: review-changes
description: "Perform a structured, risk-aware code review using graph change detection and impact analysis. Use when reviewing a diff that touches theme JavaScript. The graph indexes JavaScript only — review Liquid, CSS, and schema changes by reading the diff directly."
---

## Review Changes

Perform a thorough, risk-aware code review using the knowledge graph.

> **Scope:** graph-backed risk scoring and impact radius cover **JavaScript
> only**. A diff touching `.liquid`, CSS, schema, or locales will look empty to
> `detect_changes` — that is a blind spot, not a clean bill of health. Review
> those files by reading `git diff` directly against `CLAUDE.md` and
> `.claude/rules/`.

### Steps

1. Run `detect_changes` to get risk-scored change analysis.
2. Run `get_affected_flows` to find impacted execution paths.
3. For each high-risk function, run `query_graph` with pattern="tests_for" to check test coverage.
4. Run `get_impact_radius` to understand the blast radius.
5. For any untested changes, suggest specific test cases.

### Output Format

Provide findings grouped by risk level (high/medium/low) with:
- What changed and why it matters
- Test coverage status
- Suggested improvements
- Overall merge recommendation
