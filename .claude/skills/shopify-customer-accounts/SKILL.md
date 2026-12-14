---
name: shopify-customer-accounts
description: Use when working on customer account pages — login, register,
  account dashboard, addresses, order history, order details, password
  recovery, or any template in templates/customers/. Also for new
  customer accounts (passwordless / OTP) vs classic accounts. Triggers
  on "customer account", "login", "register", "addresses", "order
  history", "customers/", "new customer accounts", "passwordless".
---

# Shopify Customer Accounts

> **Sublime decision (2026-09-10):** this theme ships **new customer accounts
> only**, like Horizon. There is no `templates/customers/` directory and no
> `sections/customer-*` section, and none should be added. Account entry
> points are `<shopify-account>` in the header (desktop + mobile bar) and
> `routes.account_url` links. The classic-accounts material below is kept for
> reference only; use it if that decision is ever reversed.

## Use this skill when

- Creating or editing any file in `templates/customers/`
- Working on `sections/main-login.liquid`, `main-register.liquid`,
  `main-account.liquid`, `main-addresses.liquid`, `main-order.liquid`
- Implementing password recovery
- Reviewing customer pages for Theme Store compliance
- Choosing between classic and new customer accounts

Theme Store reviewers test every customer page. Half-baked customer flows
are a common rejection cause.

## Classic vs. new customer accounts

Shopify offers two customer account systems:

- **Classic customer accounts** (email + password) — fully themeable;
  uses `templates/customers/*.liquid`
- **New customer accounts** (passwordless, OTP via email) — Shopify-hosted
  UI, much less themeable; merchant turns it on in admin and most pages
  redirect to Shopify-hosted URLs

The Theme Store's required-template list does not include
`templates/customers/`; Horizon ships without them. Sublime follows Horizon:
new customer accounts only, with `<shopify-account>` as the entry point. If
the user asks "do I need to build login pages?" — no, not in this theme.

## Required pages (classic accounts)

All of these are required for Theme Store submission:

| File | Purpose |
|---|---|
| `templates/customers/login.liquid` | Email + password login form |
| `templates/customers/register.liquid` | Create account form |
| `templates/customers/account.liquid` | Account dashboard (orders + addresses link) |
| `templates/customers/order.liquid` | Single order detail |
| `templates/customers/addresses.liquid` | Address book CRUD |
| `templates/customers/reset_password.liquid` | Set new password |
| `templates/customers/activate_account.liquid` | First-time activation |

These are still typically `.liquid` (not JSON) because they're tightly
coupled to specific Shopify forms. You CAN make them JSON wrappers
around a single section if you want merchants to customize layout —
recommended for `account.liquid` and `login.liquid`.

## The Shopify forms — the heart of every page

Customer pages center on Shopify form tags. Each form has a specific name
and required hidden fields. Get these exactly right or the page breaks.

### Login form

```liquid
{%- form 'customer_login' -%}
  {%- if form.errors -%}
    <div class="form-errors" role="alert">
      {{ form.errors | default_errors }}
    </div>
  {%- endif -%}

  <label for="CustomerEmail">{{ 'customer.login.email' | t }}</label>
  <input
    type="email"
    id="CustomerEmail"
    name="customer[email]"
    autocomplete="email"
    autocorrect="off"
    autocapitalize="off"
    required
  >

  <label for="CustomerPassword">{{ 'customer.login.password' | t }}</label>
  <input
    type="password"
    id="CustomerPassword"
    name="customer[password]"
    autocomplete="current-password"
    required
  >

  <button type="submit">{{ 'customer.login.sign_in' | t }}</button>
{%- endform -%}

{%- comment -%} Forgot password — separate form within the recover_customer_password form {%- endcomment -%}
{%- form 'recover_customer_password' -%}
  <a href="#recover">{{ 'customer.login.forgot_password' | t }}</a>
  <div id="recover">
    {%- if form.posted_successfully? -%}
      <p>{{ 'customer.recover_password.success' | t }}</p>
    {%- endif -%}
    <label for="RecoverEmail">{{ 'customer.recover_password.email' | t }}</label>
    <input type="email" id="RecoverEmail" name="email" autocomplete="email" required>
    <button type="submit">{{ 'customer.recover_password.submit' | t }}</button>
  </div>
{%- endform -%}
```

### Register form

```liquid
{%- form 'create_customer' -%}
  {%- if form.errors -%}
    <div class="form-errors" role="alert">
      {{ form.errors | default_errors }}
    </div>
  {%- endif -%}

  <label for="RegisterFirstName">{{ 'customer.register.first_name' | t }}</label>
  <input type="text" id="RegisterFirstName" name="customer[first_name]" autocomplete="given-name">

  <label for="RegisterLastName">{{ 'customer.register.last_name' | t }}</label>
  <input type="text" id="RegisterLastName" name="customer[last_name]" autocomplete="family-name">

  <label for="RegisterEmail">{{ 'customer.register.email' | t }}</label>
  <input type="email" id="RegisterEmail" name="customer[email]" autocomplete="email" required>

  <label for="RegisterPassword">{{ 'customer.register.password' | t }}</label>
  <input type="password" id="RegisterPassword" name="customer[password]" autocomplete="new-password" required>

  <button type="submit">{{ 'customer.register.submit' | t }}</button>
{%- endform -%}
```

### Account dashboard

```liquid
{%- comment -%} sections/main-account.liquid {%- endcomment -%}
<section class="account">
  <h1>{{ 'customer.account.title' | t }}</h1>
  <p>{{ 'customer.account.welcome' | t: name: customer.first_name | default: customer.email }}</p>

  <a href="{{ routes.account_addresses_url }}">{{ 'customer.account.view_addresses' | t }} ({{ customer.addresses_count }})</a>
  <a href="{{ routes.account_logout_url }}">{{ 'customer.account.log_out' | t }}</a>

  <h2>{{ 'customer.orders.title' | t }}</h2>

  {%- paginate customer.orders by 20 -%}
    {%- if customer.orders.size > 0 -%}
      <table class="account-orders">
        <thead>
          <tr>
            <th>{{ 'customer.orders.order_number' | t }}</th>
            <th>{{ 'customer.orders.date' | t }}</th>
            <th>{{ 'customer.orders.payment_status' | t }}</th>
            <th>{{ 'customer.orders.fulfillment_status' | t }}</th>
            <th>{{ 'customer.orders.total' | t }}</th>
          </tr>
        </thead>
        <tbody>
          {%- for order in customer.orders -%}
            <tr>
              <td><a href="{{ order.customer_url }}">{{ order.name }}</a></td>
              <td>{{ order.created_at | date: format: 'date' }}</td>
              <td>{{ order.financial_status_label }}</td>
              <td>{{ order.fulfillment_status_label }}</td>
              <td>{{ order.total_price | money_with_currency }}</td>
            </tr>
          {%- endfor -%}
        </tbody>
      </table>

      {%- if paginate.pages > 1 -%}
        {%- render 'pagination', paginate: paginate -%}
      {%- endif -%}
    {%- else -%}
      <p>{{ 'customer.orders.none' | t }}</p>
    {%- endif -%}
  {%- endpaginate -%}
</section>
```

Notes:
- `customer.orders` is paginated; always wrap with `{% paginate ... %}`.
- `order.customer_url` (not `order.url`) is the customer-facing URL.
- `financial_status_label` and `fulfillment_status_label` are localized
  by Shopify based on the customer's locale — don't reimplement.

### Order detail page

```liquid
{%- comment -%} sections/main-order.liquid {%- endcomment -%}
{%- assign order = customer.orders | where: 'name', request.path | first | default: order -%}

<section class="order">
  <h1>{{ 'customer.order.title' | t: name: order.name }}</h1>
  <p>{{ order.created_at | date: format: 'date_at_time' }}</p>

  {%- if order.cancelled -%}
    <p class="order__cancelled">
      {{ 'customer.order.cancelled_on_html' | t: date: order.cancelled_at | date: format: 'date' }}
      <br>{{ 'customer.order.cancelled_reason' | t: reason: order.cancel_reason_label }}
    </p>
  {%- endif -%}

  {%- comment -%} Line items {%- endcomment -%}
  <table class="order-items">
    <thead>
      <tr>
        <th>{{ 'customer.order.product' | t }}</th>
        <th>{{ 'customer.order.sku' | t }}</th>
        <th>{{ 'customer.order.price' | t }}</th>
        <th>{{ 'customer.order.quantity' | t }}</th>
        <th>{{ 'customer.order.total' | t }}</th>
      </tr>
    </thead>
    <tbody>
      {%- for item in order.line_items -%}
        <tr>
          <td>
            {%- if item.url -%}<a href="{{ item.url }}">{{ item.title | escape }}</a>
            {%- else -%}{{ item.title | escape }}{%- endif -%}
            {%- for property in item.properties -%}
              {%- assign first_char = property.first | slice: 0 -%}
              {%- if property.last != blank and first_char != '_' -%}
                <small>{{ property.first }}: {{ property.last }}</small>
              {%- endif -%}
            {%- endfor -%}
          </td>
          <td>{{ item.sku }}</td>
          <td>{{ item.price | money }}</td>
          <td>{{ item.quantity }}</td>
          <td>{{ item.final_line_price | money }}</td>
        </tr>
      {%- endfor -%}
    </tbody>
    <tfoot>
      <tr><td colspan="4">{{ 'customer.order.subtotal' | t }}</td><td>{{ order.line_items_subtotal_price | money }}</td></tr>

      {%- comment -%} Discounts — REQUIRED to display {%- endcomment -%}
      {%- for discount in order.cart_level_discount_applications -%}
        <tr><td colspan="4">{{ discount.title }}</td><td>−{{ discount.total_allocated_amount | money }}</td></tr>
      {%- endfor -%}

      {%- comment -%} Shipping lines {%- endcomment -%}
      {%- for shipping in order.shipping_methods -%}
        <tr><td colspan="4">{{ 'customer.order.shipping' | t }} ({{ shipping.title }})</td><td>{{ shipping.price | money }}</td></tr>
      {%- endfor -%}

      {%- comment -%} Tax lines {%- endcomment -%}
      {%- for tax in order.tax_lines -%}
        <tr><td colspan="4">{{ tax.title }} ({{ tax.rate_percentage }}%)</td><td>{{ tax.price | money }}</td></tr>
      {%- endfor -%}

      <tr><td colspan="4"><strong>{{ 'customer.order.total' | t }}</strong></td><td><strong>{{ order.total_price | money_with_currency }}</strong></td></tr>
    </tfoot>
  </table>

  {%- comment -%} Addresses {%- endcomment -%}
  <div class="order-addresses">
    {%- if order.shipping_address -%}
      <div>
        <h2>{{ 'customer.order.shipping_address' | t }}</h2>
        <p>{{ order.shipping_address | format_address }}</p>
      </div>
    {%- endif -%}
    {%- if order.billing_address -%}
      <div>
        <h2>{{ 'customer.order.billing_address' | t }}</h2>
        <p>{{ order.billing_address | format_address }}</p>
      </div>
    {%- endif -%}
  </div>
</section>
```

`order.cart_level_discount_applications` is the same discount object as
in cart. Order-level discounts must display in the order summary —
**this is a Theme Store requirement**, the same one that applies to the
cart page.

`address | format_address` is the right way to render addresses —
Shopify formats them according to country conventions.

### Addresses page

```liquid
{%- comment -%} sections/main-addresses.liquid {%- endcomment -%}
<section class="addresses">
  <h1>{{ 'customer.addresses.title' | t }}</h1>

  {%- paginate customer.addresses by 10 -%}
    {%- for address in customer.addresses -%}
      <article class="address-card">
        {%- if address == customer.default_address -%}
          <p class="address-card__default">{{ 'customer.addresses.default' | t }}</p>
        {%- endif -%}

        <p>{{ address | format_address }}</p>

        <button type="button" data-edit-address="{{ address.id }}">{{ 'customer.addresses.edit' | t }}</button>

        {%- form 'customer_address', address -%}
          <button type="submit" name="_method" value="delete" class="address-card__delete">
            {{ 'customer.addresses.delete' | t }}
          </button>
        {%- endform -%}

        {%- form 'customer_address', address, id: 'EditAddress' | append: address.id -%}
          <input type="hidden" name="address[first_name]" value="{{ form.first_name | escape }}">
          {%- comment -%} Full edit form, hidden by default, shown by JS {%- endcomment -%}
          {%- render 'address-fields', form: form -%}
          <button type="submit">{{ 'customer.addresses.update' | t }}</button>
        {%- endform -%}
      </article>
    {%- endfor -%}

    {%- if paginate.pages > 1 -%}
      {%- render 'pagination', paginate: paginate -%}
    {%- endif -%}
  {%- endpaginate -%}

  {%- comment -%} Add new address {%- endcomment -%}
  {%- form 'customer_address', customer.new_address -%}
    <h2>{{ 'customer.addresses.add_new' | t }}</h2>
    {%- render 'address-fields', form: form -%}
    <label>
      <input type="checkbox" name="address[default]" value="1">
      {{ 'customer.addresses.set_default' | t }}
    </label>
    <button type="submit">{{ 'customer.addresses.add' | t }}</button>
  {%- endform -%}
</section>
```

Address fields snippet — use country/province selectors that Shopify
populates automatically via the `country_option_tags` filter:

```liquid
{%- comment -%} snippets/address-fields.liquid {%- endcomment -%}
<label>{{ 'customer.addresses.first_name' | t }}
  <input type="text" name="address[first_name]" value="{{ form.first_name | escape }}" autocomplete="given-name">
</label>
{%- comment -%} ... more fields ... {%- endcomment -%}

<label>{{ 'customer.addresses.country' | t }}
  <select name="address[country]" data-default="{{ form.country }}">
    {{ all_country_option_tags }}
  </select>
</label>

<label>{{ 'customer.addresses.province' | t }}
  <select name="address[province]" data-default="{{ form.province }}">
    {%- comment -%} Populated by JS from country selection {%- endcomment -%}
  </select>
</label>
```

`all_country_option_tags` outputs `<option>` tags for every country with
the right province data embedded as `data-provinces`. JS reads this to
populate the province dropdown when the country changes:

```js
class AddressForm extends HTMLElement {
  connectedCallback() {
    this.countrySelect = this.querySelector('select[name="address[country]"]');
    this.provinceSelect = this.querySelector('select[name="address[province]"]');
    this.countrySelect?.addEventListener('change', this.handleCountryChange);
    this.handleCountryChange();
  }

  handleCountryChange = () => {
    const provinces = JSON.parse(this.countrySelect.selectedOptions[0].dataset.provinces || '[]');
    this.provinceSelect.innerHTML = '';
    if (provinces.length === 0) {
      this.provinceSelect.disabled = true;
      return;
    }
    this.provinceSelect.disabled = false;
    for (const [code, name] of provinces) {
      const option = new Option(name, code);
      this.provinceSelect.add(option);
    }
    const defaultProvince = this.provinceSelect.dataset.default;
    if (defaultProvince) this.provinceSelect.value = defaultProvince;
  };
}
customElements.define('address-form', AddressForm);
```

### Reset password and activate account

These are simpler forms but commonly forgotten:

```liquid
{%- comment -%} templates/customers/reset_password.liquid {%- endcomment -%}
{%- form 'reset_customer_password' -%}
  <h1>{{ 'customer.reset_password.title' | t }}</h1>
  {%- if form.errors -%}
    <div role="alert">{{ form.errors | default_errors }}</div>
  {%- endif -%}
  <label for="ResetPassword">{{ 'customer.reset_password.password' | t }}</label>
  <input type="password" id="ResetPassword" name="customer[password]" autocomplete="new-password" required>
  <label for="ResetPasswordConfirm">{{ 'customer.reset_password.password_confirm' | t }}</label>
  <input type="password" id="ResetPasswordConfirm" name="customer[password_confirmation]" autocomplete="new-password" required>
  <button type="submit">{{ 'customer.reset_password.submit' | t }}</button>
{%- endform -%}
```

```liquid
{%- comment -%} templates/customers/activate_account.liquid {%- endcomment -%}
{%- form 'activate_customer_password' -%}
  <h1>{{ 'customer.activate_account.title' | t }}</h1>
  <p>{{ 'customer.activate_account.subtext' | t }}</p>
  {%- if form.errors -%}
    <div role="alert">{{ form.errors | default_errors }}</div>
  {%- endif -%}
  <label for="ActivatePassword">{{ 'customer.activate_account.password' | t }}</label>
  <input type="password" id="ActivatePassword" name="customer[password]" autocomplete="new-password" required>
  <label for="ActivatePasswordConfirm">{{ 'customer.activate_account.password_confirm' | t }}</label>
  <input type="password" id="ActivatePasswordConfirm" name="customer[password_confirmation]" autocomplete="new-password" required>
  <button type="submit">{{ 'customer.activate_account.submit' | t }}</button>
  <button type="submit" name="decline">{{ 'customer.activate_account.decline' | t }}</button>
{%- endform -%}
```

## Routing — use `routes`, never hardcode

Shopify locale-aware URLs differ from the literal path. Always use the
`routes` object:

```liquid
<a href="{{ routes.account_url }}">My account</a>
<a href="{{ routes.account_login_url }}">Log in</a>
<a href="{{ routes.account_register_url }}">Create account</a>
<a href="{{ routes.account_logout_url }}">Log out</a>
<a href="{{ routes.account_addresses_url }}">Addresses</a>
<a href="{{ routes.account_recover_url }}">Forgot password</a>
```

Don't hardcode `/account`. It breaks in multi-language stores.

## Showing customer state in the header

Customer presence detection happens in any section, not just customer
templates:

```liquid
{%- if customer -%}
  <a href="{{ routes.account_url }}">{{ 'header.account' | t }} ({{ customer.first_name | default: customer.email }})</a>
  <a href="{{ routes.account_logout_url }}">{{ 'header.log_out' | t }}</a>
{%- else -%}
  <a href="{{ routes.account_login_url }}">{{ 'header.log_in' | t }}</a>
{%- endif -%}
```

## Common mistakes

- ❌ Hardcoded `/account` URLs (use `routes.account_url`)
- ❌ Missing `form.errors` display — silent failures
- ❌ `autocomplete` attributes missing (kills password manager UX)
- ❌ Order-level discounts not shown on order detail page
- ❌ Address forms without province dynamic loading
- ❌ Address forms not using `format_address`
- ❌ Customer orders not paginated (breaks on accounts with many orders)
- ❌ Missing `password_confirmation` field on reset/activate
- ❌ No empty states (no orders, no addresses)
- ❌ Order detail page breaks on cancelled / refunded orders
- ❌ Activation page missing the "decline" button (Shopify requires it)
- ❌ Recover password form embedded in login but not within
  `recover_customer_password` form tag

## Before you finish

- [ ] All seven customer templates exist and render
- [ ] Login: success + error states
- [ ] Register: success + error states + duplicate email handling
- [ ] Forgot password flow end-to-end
- [ ] Reset password: success + mismatched passwords error
- [ ] Activate account: link arrives, password set, redirected
- [ ] Account dashboard shows orders + addresses count
- [ ] Empty orders state
- [ ] Empty addresses state
- [ ] Order detail: in-flight, fulfilled, cancelled, refunded all render
- [ ] Order detail: shows order discounts
- [ ] Addresses: add, edit, delete, set default
- [ ] Country/province selectors work for any country (test US + non-US)
- [ ] Header shows logged-in vs. logged-out state correctly
- [ ] All URLs use `routes.*`
- [ ] All form errors display via `form.errors | default_errors`
- [ ] `validate_theme` clean

## References

- Customer object: https://shopify.dev/docs/api/liquid/objects/customer
- Customer forms: https://shopify.dev/docs/api/liquid/tags/form#customer-forms
- Order object: https://shopify.dev/docs/api/liquid/objects/order
- Routes: https://shopify.dev/docs/api/liquid/objects/routes
