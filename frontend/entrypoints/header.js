import { EVENTS, on, prefersReducedMotion, routeUrl } from '@theme';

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

/* Desktop menu: one open item at a time; Escape and outside click close it.
   Card videos play only while their menu is open.
   open-on="hover" adds mouse hover; touch and keyboard keep the click behavior. */
class HeaderMenu extends HTMLElement {
  #hoverTimer = 0;
  #pointerType = '';
  #pinned = false;

  connectedCallback() {
    this.addEventListener('toggle', this.#onToggle, true);
    this.addEventListener('keydown', this.#onKeydown);
    document.addEventListener('click', this.#onDocumentClick);
    this.addEventListener('focusout', this.#onFocusOut);
    this.addEventListener('click', this.#onVideoToggle);
    this.addEventListener('shopify:block:select', this.#onBlockSelect);
    this.addEventListener('shopify:block:deselect', this.#onBlockDeselect);
    if (this.getAttribute('open-on') === 'hover') {
      this.addEventListener('pointerover', this.#onPointerOver);
      this.addEventListener('pointerleave', this.#onPointerLeave);
      this.addEventListener('pointerdown', this.#onPointerDown);
      this.addEventListener('click', this.#onSummaryClick);
      document.addEventListener('keydown', this.#onDocumentKeydown);
    }
  }

  disconnectedCallback() {
    this.removeEventListener('toggle', this.#onToggle, true);
    this.removeEventListener('keydown', this.#onKeydown);
    document.removeEventListener('click', this.#onDocumentClick);
    this.removeEventListener('focusout', this.#onFocusOut);
    this.removeEventListener('click', this.#onVideoToggle);
    this.removeEventListener('shopify:block:select', this.#onBlockSelect);
    this.removeEventListener('shopify:block:deselect', this.#onBlockDeselect);
    clearTimeout(this.#hoverTimer);
    this.removeEventListener('pointerover', this.#onPointerOver);
    this.removeEventListener('pointerleave', this.#onPointerLeave);
    this.removeEventListener('pointerdown', this.#onPointerDown);
    this.removeEventListener('click', this.#onSummaryClick);
    document.removeEventListener('keydown', this.#onDocumentKeydown);
  }

  #onToggle = (event) => {
    const details = event.target;
    if (!(details instanceof HTMLDetailsElement)) return;
    this.#syncVideos(details);
    if (!details.open) return;
    // The panel scrolls inside the space left below it, whatever sits above the header.
    const panel = details.querySelector(':scope > [menu-panel]');
    panel?.style.setProperty('--panel-top', `${Math.max(0, panel.getBoundingClientRect().top)}px`);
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

  #syncVideos(details) {
    const play = details.open && !prefersReducedMotion();
    for (const video of details.querySelectorAll('[menu-video]')) this.#setPlaying(video, play);
  }

  #setPlaying(video, play) {
    if (play) video.play().catch(() => {});
    else video.pause();
    video.closest('li')?.querySelector('[menu-video-toggle]')?.setAttribute('aria-pressed', String(!play));
  }

  #onVideoToggle = (event) => {
    const video = event.target.closest('[menu-video-toggle]')?.closest('li')?.querySelector('[menu-video]');
    if (video) this.#setPlaying(video, video.paused);
  };

  /* Theme editor: selecting a menu block, or a card inside it, opens its panel. */
  #onBlockSelect = (event) => {
    const details = event.target.closest('[menu-details]');
    if (!details) return;
    this.#pinned = true;
    details.open = true;
  };

  #onBlockDeselect = (event) => {
    this.#pinned = false;
    const details = event.target.closest('[menu-details]');
    if (details) details.open = false;
  };

  /* Opening waits a moment so crossing the bar opens nothing; closing waits longer
     so the pointer can travel over the gap to the panel. */
  #onPointerOver = (event) => {
    if (event.pointerType !== 'mouse' || this.#pinned) return;
    clearTimeout(this.#hoverTimer);
    const details = event.target.closest('[menu-details]');
    // An open submenu holds on longer: the way to it often crosses its neighbors.
    const submenu = this.querySelector('[menu-details] [menu-details][open]');
    const crossing =
      submenu && !submenu.contains(details) && submenu.parentElement.closest('[menu-details]').contains(details);
    this.#hoverTimer = setTimeout(() => this.#showOnly(details), details && !crossing ? 80 : 240);
  };

  #onPointerLeave = (event) => {
    if (event.pointerType !== 'mouse' || this.#pinned) return;
    clearTimeout(this.#hoverTimer);
    this.#hoverTimer = setTimeout(() => this.#showOnly(null), 240);
  };

  #onPointerDown = (event) => {
    this.#pointerType = event.pointerType;
  };

  /* Hover already opened the menu, so a mouse click follows the item's link instead of closing it. */
  #onSummaryClick = (event) => {
    const details = event.target.closest('summary')?.parentElement;
    const byKeyboard = event.detail === 0;
    if (!details?.hasAttribute('menu-details') || byKeyboard || this.#pointerType !== 'mouse') return;
    event.preventDefault();
    const url = details.getAttribute('menu-url');
    if (!url) this.#showOnly(details);
    else if (event.metaKey || event.ctrlKey) window.open(url, '_blank', 'noopener');
    else window.location.assign(url);
  };

  #onDocumentKeydown = (event) => {
    if (event.key !== 'Escape' || this.contains(document.activeElement)) return;
    clearTimeout(this.#hoverTimer);
    this.#closeAll();
  };

  /* Opens one menu and closes every other, except the menus it sits inside. */
  #showOnly(details) {
    for (const other of this.querySelectorAll('[menu-details][open]')) {
      if (!other.contains(details)) other.open = false;
    }
    if (details) details.open = true;
  }

  #closeAll() {
    for (const details of this.querySelectorAll('[menu-details][open]')) details.open = false;
  }
}

if (!customElements.get('sticky-header')) customElements.define('sticky-header', StickyHeader);
if (!customElements.get('header-menu')) customElements.define('header-menu', HeaderMenu);
