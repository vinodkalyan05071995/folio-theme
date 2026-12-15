import { announce, cart, dragToScroll, EVENTS, emit, prefersReducedMotion, routeUrl, strings } from '@theme';

/* Minimal money formatter for the client-side fallback (featured product). */
function formatMoney(cents, format) {
  const value = Number(cents) / 100;
  const pattern = /\{\{\s*(\w+)\s*\}\}/;
  const match = format.match(pattern);
  const key = match ? match[1] : 'amount';
  const withDelimiters = (decimals, thousands, decimal) => {
    const fixed = value.toFixed(decimals).split('.');
    const whole = fixed[0].replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
    return fixed[1] ? `${whole}${decimal}${fixed[1]}` : whole;
  };
  const formats = {
    amount: () => withDelimiters(2, ',', '.'),
    amount_no_decimals: () => withDelimiters(0, ',', '.'),
    amount_with_comma_separator: () => withDelimiters(2, '.', ','),
    amount_no_decimals_with_comma_separator: () => withDelimiters(0, '.', ','),
    amount_with_apostrophe_separator: () => withDelimiters(2, "'", '.'),
    amount_with_space_separator: () => withDelimiters(2, ' ', ','),
  };
  return format.replace(pattern, (formats[key] || formats.amount)());
}

class ProductInfo extends HTMLElement {
  #abort = null;

  connectedCallback() {
    this.sectionId = this.getAttribute('section-id');
    this.variants = this.#readJson('[variant-json]') || [];
    // biome-ignore lint/suspicious/noTemplateCurlyInString: Shopify money format placeholder, not a template.
    this.moneyFormat = this.#readJson('[money-format]') || '${{amount}}';
    this.addEventListener('change', this.#onChange);
    this.addEventListener('submit', this.#onSubmit);
    this.#initRecipient();
  }

  disconnectedCallback() {
    this.removeEventListener('change', this.#onChange);
    this.removeEventListener('submit', this.#onSubmit);
    this.#abort?.abort();
  }

  #readJson(selector) {
    const node = this.querySelector(selector);
    if (!node) return null;
    try {
      return JSON.parse(node.textContent);
    } catch {
      return null;
    }
  }

  get form() {
    return this.querySelector('[variant-input]')?.form || null;
  }

  /* ---------- Variant selection ---------- */
  #onChange = (event) => {
    if (event.target.closest('[recipient-toggle]')) {
      this.#toggleRecipient(event.target.checked);
      return;
    }
    if (!event.target.hasAttribute('option-input')) return;
    this.#updateLegend(event.target);
    this.#selectVariant(event.target.id);
  };

  #selectedOptions() {
    const groups = [...this.querySelectorAll('[option-group]')];
    groups.sort((a, b) => Number(a.getAttribute('option-position')) - Number(b.getAttribute('option-position')));
    return groups.map((group) => {
      const select = group.querySelector('select[option-input]');
      if (select) return select.value;
      return group.querySelector('input[option-input]:checked')?.value;
    });
  }

  #updateLegend(input) {
    const group = input.closest('[option-group]');
    const label = group?.querySelector('[selected-label]');
    if (label && input.type === 'radio') label.textContent = input.value;
  }

  async #selectVariant(focusId) {
    const options = this.#selectedOptions();
    const variant = this.variants.find((v) => v.options.every((value, i) => value === options[i]));
    const input = this.querySelector('[variant-input]');

    if (!variant) {
      this.#setButton(false, strings().unavailable);
      return;
    }

    if (input) {
      input.value = variant.id;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    this.setAttribute('variant-id', variant.id);

    if (this.hasAttribute('update-url')) {
      const url = new URL(window.location.href);
      url.searchParams.set('variant', variant.id);
      window.history.replaceState({}, '', url);
    }

    if (variant.featured_media) {
      this.querySelector('product-gallery')?.showMedia(variant.featured_media.id);
    }

    emit(EVENTS.variantChanged, { variant, sectionId: this.sectionId });
    await this.#render(variant, focusId);
  }

  async #render(variant, focusId) {
    this.#abort?.abort();
    this.#abort = new AbortController();
    const base = this.hasAttribute('update-url') ? this.getAttribute('product-url') : window.location.pathname;
    const url = new URL(base, window.location.origin);
    url.searchParams.set('variant', variant.id);
    url.searchParams.set('section_id', this.sectionId);

    try {
      const response = await fetch(url, { signal: this.#abort.signal });
      if (!response.ok) throw new Error(String(response.status));
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      const fresh = doc.querySelector('product-info');
      // The variant param only applies to the template's own product; fall back otherwise.
      if (!fresh || fresh.getAttribute('variant-id') !== String(variant.id)) {
        this.#renderClient(variant);
        return;
      }
      this.#swapRegions(doc);
      const button = doc.querySelector('[add-button]');
      if (button) this.#setButton(!button.disabled, button.textContent.trim());
      const price = this.querySelector('[region-id^="price-"]')?.textContent.replace(/\s+/g, ' ').trim();
      announce([price, button?.textContent.trim()].filter(Boolean).join('. '));
      if (focusId) document.getElementById(focusId)?.focus();
    } catch (error) {
      if (error.name === 'AbortError') return;
      this.#renderClient(variant);
    }
  }

  #swapRegions(doc) {
    for (const fresh of doc.querySelectorAll('[region-id]')) {
      const current = this.querySelector(`[region-id="${fresh.getAttribute('region-id')}"]`);
      if (!current) continue;
      if (current.querySelector('dialog[open]')) continue;
      current.replaceWith(fresh);
    }
  }

  /* Client fallback: price and button state from the variant JSON. */
  #renderClient(variant) {
    const text = strings();
    for (const priceWrap of this.querySelectorAll('[region-id^="price-"] [price]')) {
      const onSale = Boolean(variant.compare_at_price && variant.compare_at_price > variant.price);
      const current = document.createElement('span');
      current.className = 'price__current';
      current.textContent = formatMoney(variant.price, this.moneyFormat);
      const nodes = [current];
      if (onSale) {
        const compare = document.createElement('s');
        compare.className = 'price__compare';
        compare.textContent = formatMoney(variant.compare_at_price, this.moneyFormat);
        if (text.priceCompareAt) compare.setAttribute('aria-label', `${text.priceCompareAt} ${compare.textContent}`);
        nodes.push(compare);
      }
      priceWrap.replaceChildren(...nodes);
      priceWrap.classList.toggle('price--on-sale', onSale);
    }
    this.#setButton(variant.available, variant.available ? text.addToCart : text.soldOut);
  }

  #setButton(enabled, label) {
    const button = this.querySelector('[add-button]');
    if (!button) return;
    button.disabled = !enabled;
    const labelNode = button.querySelector('[add-label]');
    if (labelNode && label) labelNode.textContent = label;
    // The sticky bar submits the same form, so it mirrors the main button.
    for (const sticky of this.querySelectorAll('[region-id^="sticky-button-"] button')) {
      sticky.disabled = !enabled;
      if (label) sticky.textContent = label;
    }
  }

  /* ---------- Add to cart ---------- */
  #onSubmit = async (event) => {
    const form = event.target;
    if (!form.querySelector('[variant-input]')) return;
    event.preventDefault();
    const button = form.querySelector('[add-button]');
    const error = form.querySelector('[form-error]');
    if (button?.getAttribute('aria-busy') === 'true') return;

    button?.setAttribute('aria-busy', 'true');
    if (error) error.hidden = true;

    const offset = form.querySelector('[recipient-offset]');
    if (offset) offset.value = String(new Date().getTimezoneOffset());

    try {
      await cart.addForm(new FormData(form), 'product');
      if (window.Folio?.cartType === 'page') {
        window.location.href = routeUrl('cart_url');
        return;
      }
      announce(strings().addedToCart);
    } catch (err) {
      if (error) {
        error.textContent = err.message;
        error.hidden = false;
      }
    } finally {
      button?.removeAttribute('aria-busy');
    }
  };

  /* ---------- Gift card recipient ---------- */
  #initRecipient() {
    const toggle = this.querySelector('[recipient-toggle]');
    if (toggle) this.#toggleRecipient(toggle.checked);
  }

  #toggleRecipient(on) {
    for (const field of this.querySelectorAll('[recipient-field], [recipient-offset]')) {
      field.disabled = !on;
    }
  }
}

class ProductGallery extends HTMLElement {
  connectedCallback() {
    this.track = this.querySelector('[gallery-track]');
    this.items = [...this.querySelectorAll('[gallery-item]')];
    this.counter = this.querySelector('[gallery-current]');
    this.prev = this.querySelector('[gallery-prev]');
    this.next = this.querySelector('[gallery-next]');
    this.dots = [...this.querySelectorAll('[gallery-dot]')];
    this.current = 0;
    if (this.track) dragToScroll(this.track);
    this.prev?.addEventListener('click', () => this.#step(-1));
    this.next?.addEventListener('click', () => this.#step(1));
    for (const dot of this.dots)
      dot.addEventListener('click', () => this.#scrollTo(this.items[Number(dot.getAttribute('gallery-dot'))]));
    this.track?.addEventListener('keydown', this.#onKey);
    this.track?.addEventListener('scroll', this.#onScroll, { passive: true });
    this.addEventListener('click', this.#onZoom);

    if (this.items.length > 1 && 'IntersectionObserver' in window) {
      this.observer = new IntersectionObserver(this.#onIntersect, { root: this.track, threshold: 0.6 });
      for (const item of this.items) this.observer.observe(item);
    }
    if (this.track && 'ResizeObserver' in window) {
      this.resizeObserver = new ResizeObserver(() => this.#syncTrackRole());
      this.resizeObserver.observe(this.track);
    }
    this.#syncTrackRole();
    this.#syncControls();
    this.#initModels();
  }

  disconnectedCallback() {
    this.observer?.disconnect();
    this.resizeObserver?.disconnect();
    this.removeEventListener('click', this.#onZoom);
    this.track?.removeEventListener('keydown', this.#onKey);
    this.track?.removeEventListener('scroll', this.#onScroll);
  }

  get isCarousel() {
    return this.track.scrollWidth > this.track.clientWidth + 1;
  }

  /* A stacked gallery is plain page content: no carousel role, nothing to focus. */
  #syncTrackRole() {
    if (!this.track) return;
    if (this.isCarousel) {
      this.track.setAttribute('aria-roledescription', 'carousel');
      this.track.setAttribute('tabindex', '0');
    } else {
      this.track.removeAttribute('aria-roledescription');
      this.track.removeAttribute('tabindex');
    }
  }

  /* Stacked layouts scroll the page, so the observer tracks which media is in view. */
  #onIntersect = (entries) => {
    if (this.isCarousel) return;
    for (const entry of entries) {
      if (entry.isIntersecting) {
        this.current = this.items.indexOf(entry.target);
        this.#syncControls();
      }
    }
  };

  /* Carousels read the index from the scroll position: deterministic, including on first paint. */
  #onScroll = () => {
    if (!this.isCarousel) return;
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(() => {
      const edge = getComputedStyle(this.track).direction === 'rtl' ? 'right' : 'left';
      const start = this.track.getBoundingClientRect()[edge];
      let best = 0;
      let bestDistance = Number.POSITIVE_INFINITY;
      this.items.forEach((item, index) => {
        const distance = Math.abs(item.getBoundingClientRect()[edge] - start);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = index;
        }
      });
      if (best !== this.current) {
        this.current = best;
        this.#syncControls();
      }
    });
  };

  #onKey = (event) => {
    if (!this.isCarousel) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      this.#step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  };

  #syncControls() {
    if (this.counter) this.counter.textContent = String(this.current + 1);
    this.prev?.setAttribute('aria-disabled', String(this.current === 0));
    this.next?.setAttribute('aria-disabled', String(this.current === this.items.length - 1));
    for (const dot of this.dots) {
      const active = Number(dot.getAttribute('gallery-dot')) === this.current;
      if (active) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
      if (active && dot.matches('.product-gallery__thumb'))
        dot.scrollIntoView({
          block: 'nearest',
          inline: 'nearest',
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        });
    }
  }

  #step(delta) {
    const index = Math.min(this.items.length - 1, Math.max(0, (this.current || 0) + delta));
    this.#scrollTo(this.items[index]);
  }

  #scrollTo(item) {
    if (!item) return;
    const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
    if (this.isCarousel) {
      // Measured, not offsetLeft, so RTL tracks (negative scrollLeft) land on the right item.
      const left = item.getBoundingClientRect().left - this.track.getBoundingClientRect().left + this.track.scrollLeft;
      this.track.scrollTo({ left, behavior });
    } else {
      const top =
        item.getBoundingClientRect().top +
        window.scrollY -
        (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 0) -
        16;
      // Only scroll the page when the media is out of view.
      const rect = item.getBoundingClientRect();
      if (rect.top < 0 || rect.top > window.innerHeight * 0.6) window.scrollTo({ top, behavior });
    }
  }

  /** Brings the media with the given id into view. */
  showMedia(mediaId) {
    const item = this.items.find((node) => node.getAttribute('media-id') === String(mediaId));
    this.#scrollTo(item);
  }

  #onZoom = (event) => {
    const trigger = event.target.closest('[zoom-open]');
    if (!trigger) return;
    const dialog = this.querySelector('[zoom-dialog]');
    if (!dialog) return;
    dialog.showModal();
    const target = dialog.querySelector(`[zoom-item="${trigger.getAttribute('zoom-open')}"]`);
    target?.scrollIntoView({ block: 'start' });
    dialog.addEventListener('close', () => trigger.focus(), { once: true });
  };

  #initModels() {
    const json = this.querySelector('[model-json]');
    if (!json || !window.Shopify?.loadFeatures) return;
    window.Shopify.loadFeatures([
      {
        name: 'shopify-xr',
        version: '1.0',
        onLoad: (errors) => {
          if (errors || !window.ShopifyXR) return;
          window.ShopifyXR.addModels(JSON.parse(json.textContent));
          window.ShopifyXR.setupXRElements();
        },
      },
      {
        name: 'model-viewer-ui',
        version: '1.0',
        onLoad: (errors) => {
          if (errors || !window.Shopify.ModelViewerUI) return;
          for (const node of this.querySelectorAll('[model-media] model-viewer')) {
            new window.Shopify.ModelViewerUI(node);
          }
        },
      },
    ]);
  }
}

class ShareButton extends HTMLElement {
  connectedCallback() {
    this.querySelector('[share-trigger]')?.addEventListener('click', this.#share);
  }

  #share = async (event) => {
    const button = event.currentTarget;
    const url = button.getAttribute('share-url');
    const title = button.getAttribute('share-title');
    const status = this.querySelector('[share-status]');
    if (navigator.share) {
      try {
        await navigator.share({ url, title });
      } catch {
        /* user dismissed */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      if (status) status.textContent = strings().linkCopied || '';
    } catch {
      if (status) status.textContent = url;
    }
  };
}

if (!customElements.get('product-info')) customElements.define('product-info', ProductInfo);
if (!customElements.get('product-gallery')) customElements.define('product-gallery', ProductGallery);
if (!customElements.get('share-button')) customElements.define('share-button', ShareButton);
