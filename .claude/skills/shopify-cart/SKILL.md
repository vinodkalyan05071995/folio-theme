---
name: shopify-cart
description: Use when working on cart functionality — templates/cart.json, the
  cart drawer, cart page, cart notification, AJAX cart updates, line item
  properties, discounts in cart, gift wrapping, cart attributes, free
  shipping bars, or cart upsells. Triggers on "cart", "cart drawer",
  "cart page", "AJAX cart", "checkout button", "line item", "discount in
  cart", "cart upsell", "free shipping bar".
---

# Shopify Cart

## Use this skill when

- Creating or editing `templates/cart.json`, `sections/main-cart-*.liquid`
- Building or modifying the cart drawer (`sections/cart-drawer.liquid`)
- Working on cart notification (mini "added to cart" toast)
- Implementing AJAX cart (add, update quantity, remove without page reload)
- Wiring discounts display in cart
- Adding cart attributes, notes, gift wrapping, line item properties
- Building cart upsells, free-shipping progress bars, or recommendations
- Adding accelerated checkout buttons to the cart

## The three cart modes (Theme Store requires all three)

Themes must support three cart UX modes, controlled by a global theme
setting (`settings.cart_type`):

| Mode | Behavior |
|---|---|
| **`drawer`** | Slide-out drawer over the current page on add; full cart page also accessible |
| **`page`** | Add to cart navigates to `/cart`; no drawer |
| **`notification`** | Toast appears on add, no drawer; full cart page accessible |

This means three distinct UIs to build, all sharing the same underlying
cart state. Each must work with AJAX updates without page reloads.

## File structure for a complete cart

```
sections/
  cart-drawer.liquid           # Slide-out (mode: drawer)
  main-cart-items.liquid       # Items grid (mode: page)
  main-cart-footer.liquid      # Totals + checkout (mode: page)
  cart-notification.liquid     # Toast (mode: notification)
templates/
  cart.json                    # Full cart page (used in all 3 modes)
snippets/
  cart-item.liquid             # Single line item (shared)
  cart-totals.liquid           # Subtotal, discounts, taxes
assets/
  cart.js                      # Cart Web Components + AJAX
```

## The cart form

The cart page renders inside a `<form action="/cart" method="post">`.
Quantity changes and removals submit this form (or, with AJAX, the same
endpoint as JSON).

```liquid
{%- form 'cart', cart, id: 'cart' -%}
  {%- for item in cart.items -%}
    {%- render 'cart-item', item: item, forloop: forloop -%}
  {%- endfor -%}

  {%- comment -%} Cart note (optional) {%- endcomment -%}
  {%- if settings.show_cart_note -%}
    <label for="CartNote">{{ 'cart.note' | t }}</label>
    <textarea id="CartNote" name="note">{{ cart.note }}</textarea>
  {%- endif -%}

  {%- render 'cart-totals', cart: cart -%}

  <button type="submit" name="checkout" class="button button--primary">
    {{ 'cart.checkout' | t }}
  </button>

  {%- comment -%} Accelerated checkout — REQUIRED on cart {%- endcomment -%}
  {{ content_for_additional_checkout_buttons }}
{%- endform -%}
```

**`content_for_additional_checkout_buttons`** is the Shopify object that
renders dynamic checkout (Shop Pay, Apple Pay, Google Pay) on the cart
page. It's the equivalent of `payment_button` for the product form.
**Theme Store requires accelerated checkout buttons on both product and
cart pages.**

## Cart line item

```liquid
{%- comment -%} snippets/cart-item.liquid {%- endcomment -%}
<div class="cart-item" data-line-key="{{ item.key }}" data-line-index="{{ forloop.index }}">
  {%- comment -%} Image {%- endcomment -%}
  <a href="{{ item.url }}">
    {{ item.image
       | image_url: width: 200
       | image_tag:
         loading: 'lazy',
         widths: '100, 200, 400',
         sizes: '100px',
         alt: item.image.alt | default: item.title | escape }}
  </a>

  {%- comment -%} Details {%- endcomment -%}
  <div class="cart-item__details">
    <a href="{{ item.url }}" class="cart-item__title">{{ item.product.title | escape }}</a>

    {%- if item.product.has_only_default_variant == false -%}
      <p class="cart-item__variant">{{ item.variant.title | escape }}</p>
    {%- endif -%}

    {%- comment -%} Line item properties (gift wrap, engraving, etc.) {%- endcomment -%}
    {%- for property in item.properties -%}
      {%- assign first_char = property.first | slice: 0 -%}
      {%- if property.last != blank and first_char != '_' -%}
        <p class="cart-item__property">
          {{ property.first | escape }}: {{ property.last | escape }}
        </p>
      {%- endif -%}
    {%- endfor -%}

    {%- comment -%} Selling plan (subscriptions) {%- endcomment -%}
    {%- if item.selling_plan_allocation -%}
      <p class="cart-item__selling-plan">{{ item.selling_plan_allocation.selling_plan.name | escape }}</p>
    {%- endif -%}

    {%- comment -%} Discounts {%- endcomment -%}
    {%- if item.line_level_discount_allocations.size > 0 -%}
      <ul class="cart-item__discounts">
        {%- for allocation in item.line_level_discount_allocations -%}
          <li>{{ allocation.discount_application.title }} (−{{ allocation.amount | money }})</li>
        {%- endfor -%}
      </ul>
    {%- endif -%}
  </div>

  {%- comment -%} Quantity {%- endcomment -%}
  <quantity-input data-line-key="{{ item.key }}">
    <button type="button" name="minus" aria-label="{{ 'cart.decrease' | t }}">−</button>
    <input
      type="number"
      name="updates[]"
      value="{{ item.quantity }}"
      min="0"
      data-quantity-variant-id="{{ item.variant_id }}"
      aria-label="{{ 'cart.quantity_for' | t: title: item.product.title }}"
    >
    <button type="button" name="plus" aria-label="{{ 'cart.increase' | t }}">+</button>
  </quantity-input>

  {%- comment -%} Price (showing discount if applicable) {%- endcomment -%}
  <div class="cart-item__price">
    {%- if item.original_line_price != item.final_line_price -%}
      <s>{{ item.original_line_price | money }}</s>
      <strong>{{ item.final_line_price | money }}</strong>
    {%- else -%}
      <strong>{{ item.final_line_price | money }}</strong>
    {%- endif -%}
  </div>

  {%- comment -%} Remove {%- endcomment -%}
  <a
    href="{{ routes.cart_change_url }}?line={{ forloop.index }}&quantity=0"
    class="cart-item__remove"
    aria-label="{{ 'cart.remove' | t: title: item.product.title }}"
  >×</a>
</div>
```

Properties starting with `_` are hidden (Shopify convention for
machine-only attributes — e.g. `_subscription_id`).

## Cart totals — discounts are mandatory

```liquid
{%- comment -%} snippets/cart-totals.liquid {%- endcomment -%}
<dl class="cart-totals">
  {%- comment -%} Subtotal {%- endcomment -%}
  <dt>{{ 'cart.subtotal' | t }}</dt>
  <dd>{{ cart.items_subtotal_price | money }}</dd>

  {%- comment -%} Order-level discounts (MANDATORY display) {%- endcomment -%}
  {%- for discount in cart.cart_level_discount_applications -%}
    <dt class="cart-totals__discount-label">{{ discount.title }}</dt>
    <dd class="cart-totals__discount-amount">−{{ discount.total_allocated_amount | money }}</dd>
  {%- endfor -%}

  {%- comment -%} Total {%- endcomment -%}
  <dt class="cart-totals__total-label">{{ 'cart.total' | t }}</dt>
  <dd class="cart-totals__total-amount">{{ cart.total_price | money }}</dd>
</dl>

{%- comment -%} Taxes and shipping disclosure {%- endcomment -%}
<p class="cart-totals__notice">
  {%- if cart.taxes_included and shop.shipping_policy.body != blank -%}
    {{ 'cart.taxes_included_and_shipping_policy_html' | t: link: shop.shipping_policy.url }}
  {%- elsif cart.taxes_included -%}
    {{ 'cart.taxes_included_but_shipping_at_checkout' | t }}
  {%- elsif shop.shipping_policy.body != blank -%}
    {{ 'cart.taxes_and_shipping_policy_at_checkout_html' | t: link: shop.shipping_policy.url }}
  {%- else -%}
    {{ 'cart.taxes_and_shipping_at_checkout' | t }}
  {%- endif -%}
</p>
```

**Theme Store explicitly requires discounts to be displayed at the line
item level AND the order level**, in the cart, the checkout summary, and
the order confirmation. Always render both `line_level_discount_allocations`
on each item AND `cart_level_discount_applications` in the totals.

## AJAX cart — the modern pattern

Use the Cart API endpoints:

| Endpoint | Purpose |
|---|---|
| `POST /cart/add.js` | Add item(s) |
| `POST /cart/update.js` | Update quantities, attributes, note |
| `POST /cart/change.js` | Change one line item |
| `POST /cart/clear.js` | Empty cart |
| `GET /cart.js` | Current cart state as JSON |
| `GET /?section_id=cart-drawer` | Server-rendered section (Section Rendering API) |

The Section Rendering API is the modern way to keep cart UI in sync.
Instead of rebuilding markup in JS, fetch the re-rendered Liquid:

```js
async function refreshCart() {
  const response = await fetch('/?sections=cart-drawer,cart-icon-bubble,cart-notification');
  const data = await response.json();

  // Each key in data is rendered HTML for that section
  document.querySelector('cart-drawer').innerHTML = data['cart-drawer'];
  document.querySelector('cart-icon-bubble').innerHTML = data['cart-icon-bubble'];
}
```

Pass multiple section IDs comma-separated in the `sections` query param.
The response is `{"section-id": "rendered HTML"}`.

A full add-to-cart flow:

```js
class ProductForm extends HTMLElement {
  connectedCallback() {
    this.form = this.querySelector('form');
    this.form.addEventListener('submit', this.handleSubmit);
  }

  handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(this.form);
    formData.append('sections', 'cart-drawer,cart-icon-bubble');

    const response = await fetch('/cart/add.js', {
      method: 'POST',
      body: formData,
      headers: { 'Accept': 'application/javascript' }
    });

    if (!response.ok) {
      const error = await response.json();
      this.showError(error.description);
      return;
    }

    const result = await response.json();
    document.querySelector('cart-drawer')?.refresh(result.sections);
    document.dispatchEvent(new CustomEvent('cart:updated', { detail: result }));
  };
}
customElements.define('product-form', ProductForm);
```

## Cart drawer

```liquid
{%- comment -%} sections/cart-drawer.liquid {%- endcomment -%}
<cart-drawer class="cart-drawer{% if cart.item_count == 0 %} is-empty{% endif %}" aria-modal="true" role="dialog">
  <button class="cart-drawer__close" aria-label="{{ 'cart.close' | t }}">×</button>
  <h2>{{ 'cart.title' | t }}</h2>

  {%- if cart.item_count > 0 -%}
    <ul class="cart-drawer__items">
      {%- for item in cart.items -%}
        <li>{%- render 'cart-item', item: item, forloop: forloop -%}</li>
      {%- endfor -%}
    </ul>
    {%- render 'cart-totals', cart: cart -%}
    <a href="{{ routes.cart_url }}" class="button">{{ 'cart.view_cart' | t }}</a>
    <form action="{{ routes.cart_url }}" method="post">
      <button type="submit" name="checkout" class="button button--primary">
        {{ 'cart.checkout' | t }}
      </button>
      {{ content_for_additional_checkout_buttons }}
    </form>
  {%- else -%}
    <p class="cart-drawer__empty">{{ 'cart.empty' | t }}</p>
    <a href="{{ routes.all_products_collection_url }}" class="button">
      {{ 'cart.continue_shopping' | t }}
    </a>
  {%- endif -%}
</cart-drawer>
```

A11y essentials for the drawer:
- `role="dialog"` and `aria-modal="true"`
- Focus trap when open
- Escape key closes
- Focus restored to the trigger when closed
- Backdrop click closes (with confirmation if items just added)

## Free shipping progress bar

A common cart upsell pattern. Define a `cart.free_shipping_threshold`
setting (in cents). Then:

```liquid
{%- assign threshold = settings.free_shipping_threshold | times: 100 -%}
{%- assign remaining = threshold | minus: cart.total_price -%}

{%- if threshold > 0 -%}
  <div class="shipping-progress" role="status" aria-live="polite">
    {%- if remaining > 0 -%}
      <p>{{ 'cart.shipping_progress_html' | t: amount: remaining | money }}</p>
      <progress max="{{ threshold }}" value="{{ cart.total_price }}"></progress>
    {%- else -%}
      <p>{{ 'cart.free_shipping_unlocked' | t }} 🎉</p>
    {%- endif -%}
  </div>
{%- endif -%}
```

## Cart attributes and notes

```liquid
{%- comment -%} Custom attributes (e.g. delivery date, gift recipient) {%- endcomment -%}
<label for="DeliveryDate">{{ 'cart.delivery_date' | t }}</label>
<input
  type="date"
  id="DeliveryDate"
  name="attributes[Delivery Date]"
  value="{{ cart.attributes['Delivery Date'] }}"
>
```

Attributes are stored on the cart and forwarded to the order. They're
strings indexed by name. Persist via the cart form or `POST /cart/update.js`.

## Cart upsells / recommendations

Add a recommendations section to the cart, fetched async:

```liquid
<product-recommendations
  data-url="{{ routes.product_recommendations_url }}?section_id=cart-recommendations&product_id={{ cart.items.first.product_id }}&limit=4&intent=complementary"
></product-recommendations>
```

The `intent=complementary` parameter tells Shopify to surface items
typically purchased together, not similar items.

## Common mistakes

- ❌ Missing `content_for_additional_checkout_buttons` on cart page
- ❌ Discounts shown at one level but not the other (line vs. order)
- ❌ Quantity input that doesn't respect inventory limits
- ❌ Properties starting with `_` rendered in the UI (Shopify convention:
  hide them)
- ❌ AJAX add that doesn't refresh the cart icon count
- ❌ Drawer that traps focus but doesn't release on close
- ❌ Drawer that doesn't close on Escape
- ❌ Cart that loses note/attributes when refreshed via AJAX (forgot to
  include them in the refresh)
- ❌ Hardcoded "Free shipping over $50" text instead of merchant setting
- ❌ Cart page that doesn't gracefully handle empty state
- ❌ Selling plan / subscription line items rendered without their
  cadence label

## Before you finish

- [ ] All three cart modes work (drawer, page, notification)
- [ ] Accelerated checkout renders on cart page AND drawer
- [ ] Add to cart updates cart count without page reload
- [ ] Quantity changes work with AJAX
- [ ] Remove works with AJAX
- [ ] Line-item discounts displayed
- [ ] Order-level discounts displayed
- [ ] Subscription/selling plan labels render
- [ ] Cart note (if enabled) persists
- [ ] Cart attributes (if used) persist
- [ ] Empty cart state styled
- [ ] Drawer: focus trap, Escape, focus restore
- [ ] Free shipping bar (if used) reads from a merchant setting
- [ ] `validate_theme` clean

## References

- Cart API: https://shopify.dev/docs/api/ajax/reference/cart
- Section Rendering API: https://shopify.dev/docs/api/section-rendering
- `cart` object: https://shopify.dev/docs/api/liquid/objects/cart
- Discount applications: https://shopify.dev/docs/api/liquid/objects/discount_application
