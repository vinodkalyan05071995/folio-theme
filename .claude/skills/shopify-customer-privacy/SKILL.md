---
name: shopify-customer-privacy
description: "Shopify's browser-side Customer Privacy API (window.Shopify.customerPrivacy) — loading it via Shopify.loadFeatures, checking what processing is allowed (analytics / marketing / preferences / sale of data), the visitorConsentCollected event, setTrackingConsent, shouldShowBanner, consent metafields, and the legacy methods to avoid. Load whenever theme JS stores non-essential data, fires a pixel or third-party script, personalises by tracked behaviour, or when the task mentions consent, GDPR, CCPA, cookie banner, tracking, or privacy."
---

# Customer Privacy API — Skeleton Theme

`window.Shopify.customerPrivacy` is a **browser-only** API on Shopify-hosted
storefronts. It answers one question for theme code: *am I allowed to do this
processing for this visitor right now?*

Two very different jobs use it. Know which one you're doing:

| Job | Who does it | Theme's role |
|---|---|---|
| **Respect consent** — gate storage, pixels, third-party scripts | The theme | This is almost always the task. |
| **Collect consent** — render a cookie banner and call `setTrackingConsent` | Shopify's built-in banner or a privacy app | Don't build one unless explicitly asked. |

**Never read or write Shopify's cookies directly.** They are versioned and will
change; go through this API or the processing silently breaks.

---

## Loading the API

The API is not on the page until you ask for it. `loadFeatures` is async, and
the callback fires once `window.Shopify.customerPrivacy` exists:

```js
window.Shopify?.loadFeatures?.(
  [{ name: 'consent-tracking-api', version: '0.1' }],
  (error) => {
    if (error) return               // API unavailable — do not assume consent
    startGatedWork()
  }
)
```

Guard every access with optional chaining. `window.Shopify` is absent in
non-Shopify contexts (local test harnesses, Playwright fixtures), and
`loadFeatures` can fail.

This is **not** a forbidden CDN script — Shopify injects the feature itself, so
it doesn't violate the "no JS from CDN URLs" rule in `CLAUDE.md`.

---

## Check what processing is allowed

These four methods are the ones to use. Each folds together the merchant's
privacy settings, the visitor's region, and the visitor's actual consent —
which is why they're right and `currentVisitorConsent()` is not:

```js
const cp = window.Shopify.customerPrivacy

cp.preferencesProcessingAllowed()   // language, currency, size, saved UI state
cp.analyticsProcessingAllowed()     // how the storefront was used
cp.marketingAllowed()               // attribution, targeted advertising
cp.saleOfDataAllowed()              // sharing with third parties
```

Pick the purpose that matches the *reason* you're storing data, not the
mechanism. Remembering a chosen swatch is `preferences`; sending a view event to
an ad platform is `marketing`.

Defaults follow merchant configuration: in regions configured to require
consent, non-essential purposes are **denied** until consent is given;
elsewhere everything is allowed by default.

### React to consent changes

Consent can arrive after your code ran, so read once **and** subscribe:

```js
document.addEventListener('visitorConsentCollected', (event) => {
  if (event.detail.analyticsAllowed) startAnalytics()
})
```

Two traps:

- The event fires **only when consent changes** — never on listener attach.
  Adding the listener alone leaves you blind for the initial state.
- The event `detail` keys are **not** the method names:

  ```js
  { marketingAllowed, saleOfDataAllowed, analyticsAllowed, preferencesAllowed }
  ```

  Note `analyticsAllowed` / `preferencesAllowed` (no `Processing`).

### Region and consent id

```js
cp.getRegion()     // 'USCA', 'CAON', 'GBENG'… ISO 3166-2, '' if undetermined
cp.consentId()     // the visitor's consent id, for the merchant's audit log
```

---

## Gating theme behaviour

The theme's own persistence is the common case. Decide per feature whether it is
**essential** (the visitor asked for it and it makes the current interaction
work) or **non-essential** (it exists to remember or observe them).

```js
// ✓ essential — restoring an in-progress bundle across a refresh
sessionStorage.setItem(key, JSON.stringify(items))

// ✓ non-essential — gate it
if (window.Shopify?.customerPrivacy?.preferencesProcessingAllowed?.()) {
  localStorage.setItem('recently-viewed', JSON.stringify(ids))
}
```

Rules of thumb for this theme:

- Short-lived `sessionStorage` that only completes the current task (the product
  bundle's refresh persistence) is functional — leave it alone.
- Anything persisted across visits (`localStorage`), anything named "recently
  viewed" / "recommended for you", and any third-party pixel or script must be
  gated.
- When the API is unavailable, do **not** silently opt the visitor in for a new
  non-essential feature. Skip the work; the feature degrades.
- Put shared checks in `frontend/utilities/` and import them — never copy the
  `loadFeatures` block into several section files.

---

## Collecting consent (only when explicitly asked)

Record consent **only** from a real visitor interaction — never automatically on
page load, and never on the visitor's behalf.

```js
window.Shopify.customerPrivacy.setTrackingConsent(
  { analytics: true, marketing: false, preferences: true },
  () => console.log('consent captured')
)
```

Pass one or more of `analytics`, `marketing`, `preferences`. Omitted purposes
are left untouched.

`sale_of_data` is separate and **opt-out**: `false` blocks sale/sharing, and it
belongs in a customer-initiated opt-out flow, not a load-time banner.

```js
cp.setTrackingConsent({ sale_of_data: false }, () => {})
```

The GPC browser signal is honoured automatically in configured regions and
cannot be overridden through `setTrackingConsent`.

### Reading raw consent and banner eligibility

```js
cp.currentVisitorConsent()   // { marketing: 'yes'|'no'|'', analytics: …, preferences: …, sale_of_data: … }
cp.shouldShowBanner()        // true if in a banner region AND consent not yet set
cp.saleOfDataRegion()        // true if the visitor may opt out of data sale
```

`''` means undeclared. Use these to decide **UI**, never to decide whether
processing is permitted — that's what the `Allowed` methods are for.

### Consent metafields

Custom state stored alongside consent, also readable from checkout UI
extensions. Limits are strict and silently unforgiving:

```js
cp.setTrackingConsent({ metafields: [{ key: 'banner-variant', value: 'b' }] })
cp.getTrackingConsentMetafield('banner-variant')
```

| Constraint | Limit |
|---|---|
| `key` | ≤ 25 characters |
| `value` | ≤ 100 characters (`null` deletes) |
| whole `metafields` object | < 250 characters |

---

## Headless / custom storefronts

Not applicable to this theme, but if you ever hit it: `setTrackingConsent` needs
`headlessStorefront: true`, `checkoutRootDomain`, `storefrontRootDomain`, and
`storefrontAccessToken`; checkout must share the storefront's root domain or
consent can't be read across it; and the checkout domain must be allowed in the
Content Security Policy.

---

## Legacy — recognise, never write

Present in old themes and blog posts. If you find these, migrate them:

| Legacy | Replacement |
|---|---|
| `shouldShowGDPRBanner()` | `shouldShowBanner()` |
| `shouldShowCCPABanner()` | `saleOfDataRegion()` |
| `userCanBeTracked()` | `analyticsProcessingAllowed()` + `marketingAllowed()` |
| `userDataCanBeSold()` | `saleOfDataAllowed()` |
| `setTrackingConsent(true, cb)` | `setTrackingConsent({ analytics: true, marketing: true }, cb)` |
| `trackingConsentAccepted` event | `visitorConsentCollected` event |

The boolean form still works (it maps to analytics + marketing), but don't
introduce it.

---

## Rules

- **Never** read or write Shopify cookies directly — always go through the API.
- **Never** call `setTrackingConsent` outside a direct visitor interaction.
- **Never** build a cookie banner into the theme unless the task explicitly asks
  for one — that surface belongs to Shopify's banner or a privacy app.
- **Always** use the `Allowed` methods to decide processing;
  `currentVisitorConsent()` misses merchant settings and region.
- **Always** read state once *and* listen for `visitorConsentCollected` — the
  event never replays the initial value.
- **Always** guard with `window.Shopify?.customerPrivacy?.` — the API may never
  load.
- Watch the `detail` key names: `analyticsAllowed`, not
  `analyticsProcessingAllowed`.
- Legal compliance is the merchant's call, not the theme's — surface the
  gate, don't editorialise about which regions need it.

## References

- <https://shopify.dev/docs/api/customer-privacy>
- <https://www.shopify.com/legal/cookies>
- <https://help.shopify.com/manual/privacy-and-security/privacy/customer-privacy-settings/privacy-settings>
