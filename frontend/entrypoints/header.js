import { EVENTS, on, routeUrl } from '@theme';

/* Sticky island header: condenses past a threshold, optionally slides away on
   scroll down and back on scroll up, and keeps --header-height current. */
class StickyHeader extends HTMLElement {
  #ticking = false;
  #off = null;
  #resize = null;
  #lastY = 0;

  connectedCallback() {
    this.#measure();
    this.#onScroll();
    if (this.hasAttribute('sticky')) {
      window.addEventListener('scroll', this.#requestUpdate, { passive: true });
    }
    this.#off = on(EVENTS.cartUpdated, (event) => this.#updateCount(event.detail));
    // Rotation and viewport resizes change the height that sticky offsets depend on.
    const header = this.querySelector('[site-header]');
    if (header && 'ResizeObserver' in window) {
      this.#resize = new ResizeObserver(() => this.#measure());
      this.#resize.observe(header);
    }
  }

  disconnectedCallback() {
    window.removeEventListener('scroll', this.#requestUpdate);
    this.#resize?.disconnect();
    this.#off?.();
  }

  #requestUpdate = () => {
    if (this.#ticking) return;
    this.#ticking = true;
    requestAnimationFrame(() => {
      this.#ticking = false;
      this.#onScroll();
    });
  };

  #onScroll() {
    const y = window.scrollY;
    this.#updateHidden(y);
    this.#lastY = y;

    const condensed = this.hasAttribute('sticky') && y > 48;
    if (condensed === this.hasAttribute('condensed')) return;
    this.toggleAttribute('condensed', condensed);
    // Measure after the condensed styles apply.
    requestAnimationFrame(() => this.#measure());
  }

  #updateHidden(y) {
    if (!this.hasAttribute('hide-on-scroll')) return;
    const busy = this.matches(':focus-within') || this.querySelector('[menu-details][open]');
    const threshold = (this.querySelector('[site-header]')?.offsetHeight || 80) * 2;
    let away = this.hasAttribute('scrolled-away');
    if (busy || y < threshold) away = false;
    else if (y > this.#lastY + 4) away = true;
    else if (y < this.#lastY - 4) away = false;
    this.toggleAttribute('scrolled-away', away);
  }

  #measure() {
    const header = this.querySelector('[site-header]');
    if (header) document.documentElement.style.setProperty('--header-height', `${header.offsetHeight}px`);
  }

  async #updateCount(detail = {}) {
    let count = detail.cart?.item_count;
    if (typeof count !== 'number') {
      try {
        const response = await fetch(`${routeUrl('cart_url')}.js`, { headers: { Accept: 'application/json' } });
        count = (await response.json()).item_count;
      } catch {
        return;
      }
    }
    const link = this.querySelector('[cart-link]');
    const badge = this.querySelector('[cart-count]');
    if (badge) {
      badge.textContent = String(count);
      badge.hidden = count === 0;
    }
    if (link) {
      const template = link.getAttribute(count === 1 ? 'label-one' : 'label-other') || '';
      link.setAttribute('aria-label', template.replace('[count]', String(count)));
    }
  }
}

/* Desktop menu: one open item at a time; Escape and outside click close it. */
class HeaderMenu extends HTMLElement {
  connectedCallback() {
    this.addEventListener('toggle', this.#onToggle, true);
    this.addEventListener('keydown', this.#onKeydown);
    document.addEventListener('click', this.#onDocumentClick);
    this.addEventListener('focusout', this.#onFocusOut);
  }

  disconnectedCallback() {
    this.removeEventListener('toggle', this.#onToggle, true);
    this.removeEventListener('keydown', this.#onKeydown);
    document.removeEventListener('click', this.#onDocumentClick);
    this.removeEventListener('focusout', this.#onFocusOut);
  }

  #onToggle = (event) => {
    const details = event.target;
    if (!(details instanceof HTMLDetailsElement) || !details.open) return;
    // Close siblings at the same level.
    const parentList = details.closest('ul');
    for (const other of parentList.querySelectorAll(':scope > li > [menu-details][open]')) {
      if (other !== details) other.open = false;
    }
  };

  #onKeydown = (event) => {
    if (event.key !== 'Escape') return;
    const open = event.target.closest('[menu-details][open]');
    if (!open) return;
    open.open = false;
    open.querySelector('summary')?.focus();
  };

  #onDocumentClick = (event) => {
    if (this.contains(event.target)) return;
    this.#closeAll();
  };

  #onFocusOut = (event) => {
    if (event.relatedTarget && this.contains(event.relatedTarget)) return;
    this.#closeAll();
  };

  #closeAll() {
    for (const details of this.querySelectorAll('[menu-details][open]')) details.open = false;
  }
}

if (!customElements.get('sticky-header')) customElements.define('sticky-header', StickyHeader);
if (!customElements.get('header-menu')) customElements.define('header-menu', HeaderMenu);
