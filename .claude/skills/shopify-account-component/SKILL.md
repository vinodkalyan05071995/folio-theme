---
name: shopify-account-component
description: "Shopify's customer-engagement storefront components: the <shopify-account> account sheet and the login_button Liquid filter (Sign in with Shop / Follow on Shop). Covers header placement, the menu handle contract, the signed-out avatar slot, CSS parts and variables, and the theme's own implementation. Load when adding or changing account sign-in UI, the account avatar, or a Shop sign-in / follow button."
---

# Shopify Account Component & Login Button

Shopify ships two ready-made customer-engagement surfaces. **Both are owned by
Shopify** — it can update their markup and behaviour independently of the theme,
so treat them as black boxes and only style through the documented hooks.

- `<shopify-account>` — avatar + account sheet (sign-in options and menu links)
- `{{ shop | login_button }}` — a "Sign in with Shop" / "Follow on Shop" button

Never hand-roll a sign-in sheet or a Shop button to replace these.

---

## `<shopify-account>`

An avatar in the header. Clicking it opens an account sheet with sign-in
options (Shop recognition, social providers, passwordless, email + marketing
opt-in) and menu links such as **Orders** and **Profile**. Customers sign in and
**stay on the storefront** rather than being sent to an account page.

Avatar states:

| State | Renders |
|---|---|
| Signed out | Default account icon — override via the `signed-out-avatar` slot or CSS part |
| Signed in | The customer's initial, or their Shop profile picture |

On shops using **legacy** customer accounts the avatar links straight to the
sign-in page instead of opening the sheet. Behaviour degrades on its own — no
theme branching needed.

### Required guard

Always wrap it, or it renders for shops with accounts disabled:

```liquid
{%- if shop.customer_accounts_enabled -%}
  <shopify-account menu="{{ account_menu }}"></shopify-account>
{%- endif -%}
```

### The `menu` attribute takes a HANDLE

This is the easiest thing to get wrong. The `menu` attribute expects a menu
**handle**. A `link_list` setting outputs the menu **title**, so the docs'
example (`menu="{{ section.settings.customer_account_menu }}"`) yields
`Customer account main menu` rather than `customer-account-main-menu`.

```liquid
{%- comment -%} ✓ resolves to the handle {%- endcomment -%}
{%- assign account_menu = section.settings.customer_account_menu.handle | default: 'customer-account-main-menu' -%}
<shopify-account menu="{{ account_menu }}"></shopify-account>

{%- comment -%} ✗ outputs the menu title {%- endcomment -%}
<shopify-account menu="{{ section.settings.customer_account_menu }}"></shopify-account>
```

Verify by reading the rendered attribute back:
`document.querySelector('shopify-account').getAttribute('menu')`.

### Merchant setting

Expose the menu so merchants can re-point it. Default to
`customer-account-main-menu` so the sheet's links match the account pages —
merchants edit it in the admin under **Content → Menus**.

```json
{
  "type": "link_list",
  "id": "customer_account_menu",
  "label": "t:sections.header.settings.customer_account_menu.label",
  "info": "t:sections.header.settings.customer_account_menu.info",
  "default": "customer-account-main-menu"
}
```

> A section may hold **several** `link_list` settings — the header carries
> `menu`, `mobile_menu` and `customer_account_menu` and uploads fine. There is
> no one-per-section limit.

### Styling

Only the signed-out avatar is really yours. Slot your own markup so it matches
the theme's other icon buttons:

```liquid
<shopify-account class="header__account" menu="{{ account_menu }}">
  <span slot="signed-out-avatar" class="header__icon-btn flex-center" aria-label="{{ account_label }}">
    {%- render 'icon', icon_name: 'account', width: 20, height: 20 -%}
  </span>
</shopify-account>
```

Or restyle the built-in one via its CSS part:

```scss
shopify-account::part(signed-out-avatar) { padding: 12px; }
```

The sheet and signed-in avatar live in shadow DOM and accept **only** Shopify's
documented CSS variables — ordinary selectors will not reach inside:

```scss
.header__account {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  --shopify-account-signed-in-avatar-size: 28px;
}
```

Others include `--shopify-account-signed-in-avatar-color-background` and
`--shopify-account-signed-in-avatar-color-text`. Check the component reference
for the current list before inventing one.

### Placement

Put it in the header and keep it reachable on **both** mobile and desktop. In
this theme the actions bar is desktop-only, so if it must appear on mobile,
tag it `header-action-portable` and `header.js` relocates it into the drawer
footer on a `matchMedia` breakpoint (same mechanism as the phone and
store-locator blocks).

---

## `{{ shop | login_button }}`

Renders a Shop button. The `shop` object is required for validation only.

```liquid
{{ shop | login_button }}                      {%- comment -%} sign in {%- endcomment -%}
{{ shop | login_button: action: 'follow' }}    {%- comment -%} follow in the Shop app {%- endcomment -%}
```

| `action` | Behaviour |
|---|---|
| `default` | Authentication only |
| `follow` | Follows the shop in the Shop app after auth — **needs extra setup in the admin**, so don't ship it as a default |

Prefer `<shopify-account>` for header sign-in: it already offers Shop sign-in
alongside email and social. Reach for `login_button` when you specifically want
a standalone Shop button, e.g. a "Follow on Shop" call to action.

---

## Folio's implementation

`sections/header.liquid` renders `<shopify-account>` beside the search and cart icon buttons, styled through the `.icon-button` class so it matches on desktop and mobile. The footer's "Show Follow on Shop" setting renders `login_button` with `action: 'follow'`; colours are never modified (Theme Store rule).
