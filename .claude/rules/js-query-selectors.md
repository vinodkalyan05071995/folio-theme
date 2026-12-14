# Rule: JS targets elements by plain attribute, never by class

Every element JavaScript reads, listens to, or mutates is selected by an
attribute selector. No class selectors in JS. No `data-` prefix.

```js
// ✓
this.querySelector('[slide]')
this.querySelector('[play-btn]')
root.querySelectorAll('[tab-panel]')

// ✗ class selector — a styling contract, not a JS one
this.querySelector('.slide')

// ✗ data- prefix
this.querySelector('[data-slide]')
```

If the element has no suitable attribute yet, add one in the same change:

```liquid
<button play-btn aria-label="{{ 'accessibility.play' | t }}">…</button>
```

Attribute names are kebab-case and describe the role (`[close-btn]`,
`[drawer-panel]`), not the look (`[red-button]`). Tests use the same
attributes, so renaming one is a change to the test suite too.

**Why:** class names belong to CSS and get renamed by styling work. A plain
attribute is an explicit, stable hook that makes the JS ↔ markup coupling
visible in the HTML and survives restyling.
