import { announce, cart, EVENTS, fetchSections, on, openDialog, registerCartSection, routeUrl, strings } from '@theme';

/**
 * Cart page and cart drawer. Quantity, remove and note changes go through the
 * shared cart API; every registered cart section re-renders from the response.
 * Without JavaScript the cart form posts `updates[]` and `note` as usual.
 */
class CartItems extends HTMLElement {
  #pending = new Map();
  #timer = null;

  connectedCallback() {
    this.sectionId = this.getAttribute('section-id');
    registerCartSection(this.sectionId);
    this.addEventListener('change', this.#onChange);
    this.addEventListener('click', this.#onClick);
    this.offUpdated = on(EVENTS.cartUpdated, this.#onUpdated);
    this.offError = on(EVENTS.cartError, this.#onError);
  }

  disconnectedCallback() {
    this.removeEventListener('change', this.#onChange);
    this.removeEventListener('click', this.#onClick);
    this.offUpdated?.();
    this.offError?.();
    clearTimeout(this.#timer);
  }

  #onChange = (event) => {
    const target = event.target;
    if (target.hasAttribute('cart-qty')) {
      this.#queue(target.getAttribute('line-key'), Number(target.value) || 0);
    } else if (target.hasAttribute('cart-note')) {
      // The note is saved silently; re-rendering mid-typing would be disruptive.
      fetch(`${routeUrl('cart_update_url')}.js`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ note: target.value }),
      }).catch(() => {});
    }
  };

  #onClick = (event) => {
    const remove = event.target.closest('a[cart-remove]');
    if (!remove) return;
    event.preventDefault();
    this.#queue(remove.getAttribute('line-key'), 0, true);
  };

  /** Batches quick successive changes into one /cart/update request keyed by line item key. */
  #queue(key, quantity, immediate = false) {
    if (!key) return;
    this.#pending.set(key, quantity);
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.#flush(), immediate ? 0 : 400);
  }

  async #flush() {
    if (this.#pending.size === 0) return;
    const updates = Object.fromEntries(this.#pending);
    this.#pending.clear();
    this.#setError('');
    this.setAttribute('aria-busy', 'true');
    try {
      await cart.update({ updates }, this);
    } catch {
      // The cartError listener shows the message and restores server state.
    } finally {
      this.removeAttribute('aria-busy');
    }
  }

  #onUpdated = (event) => {
    const { sections, source, action } = event.detail || {};
    const doc = sections?.[this.sectionId];
    if (doc) this.#swap(doc);

    if (source === this) announce(strings().cartUpdated);

    if (action === 'add' && this.hasAttribute('drawer') && window.Folio?.cartType === 'drawer') {
      openDialog('cart-drawer');
      announce(strings().addedToCart);
    }
  };

  #onError = async (event) => {
    if (event.detail?.source !== this) return;
    try {
      const docs = await fetchSections(window.location.pathname, [this.sectionId]);
      if (docs[this.sectionId]) this.#swap(docs[this.sectionId]);
    } catch {
      // Keep the current markup if the refresh fails.
    }
    this.#setError(event.detail.message || strings().cartError);
  };

  #setError(message) {
    const region = this.querySelector('[cart-error]');
    if (region) region.textContent = message;
  }

  #swap(doc) {
    const nextRoot = doc.querySelector('[cart-root]');
    const currentRoot = this.querySelector('[cart-root]');
    if (!nextRoot || !currentRoot) return;

    const active = document.activeElement;
    const hadFocus = Boolean(active && this.contains(active));
    const activeId = hadFocus ? active.id : '';
    // Quantity buttons have no id; find the same one again by line key and direction.
    const qtyLine = hadFocus
      ? active.closest('quantity-input')?.querySelector('[cart-qty]')?.getAttribute('line-key')
      : null;
    const qtyStep = hadFocus ? active.getAttribute('qty-step') : null;

    // Lines, totals and any [cart-swap] part are replaced in place so accelerated
    // checkout buttons keep working; an empty/filled change swaps the whole root.
    const parts = ['[cart-lines]', '[cart-summary]'];
    const canPartial =
      this.hasAttribute('partial-swap') &&
      parts.every((s) => nextRoot.querySelector(s) && currentRoot.querySelector(s));

    if (canPartial) {
      for (const selector of [...parts, '[cart-swap]']) {
        const next = nextRoot.querySelector(selector);
        const current = currentRoot.querySelector(selector);
        if (next && current) current.replaceWith(next);
      }
    } else {
      currentRoot.replaceWith(nextRoot);
    }

    if (!hadFocus || (active.isConnected && this.contains(active))) return;
    let restored = activeId ? document.getElementById(activeId) : null;
    if (!restored && qtyLine && qtyStep) {
      restored = this.querySelector(`[cart-qty][line-key="${CSS.escape(qtyLine)}"]`)
        ?.closest('quantity-input')
        ?.querySelector(`[qty-step="${qtyStep}"]`);
    }
    if (restored && this.contains(restored)) {
      restored.focus({ preventScroll: true });
    } else {
      // The focused control is gone (line removed); keep focus inside the cart.
      this.querySelector('[cart-heading]')?.focus({ preventScroll: true });
    }
  }
}

if (!customElements.get('cart-items')) customElements.define('cart-items', CartItems);
