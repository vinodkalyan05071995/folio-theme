import { announce } from '@theme';

const SWIPE = 40;
// A card counts as visible when about 85% of it fits.
const FIT = 0.15;

// Editor re-renders replace the element; keep each section's position across them.
const saved = new Map();

/** Intro + card row moved by a transform, one card per step. Zigzag resizes cards around the lead. */
class CardCarousel extends HTMLElement {
  #events = null;
  #resize = null;
  #frame = 0;
  #index = 0;
  #max = 0;
  #visible = 1;
  #startX = null;
  #swiped = false;

  connectedCallback() {
    this.viewport = this.querySelector('[carousel-viewport]');
    this.track = this.querySelector('[carousel-track]');
    this.cards = [...this.querySelectorAll('[carousel-card]')];
    if (!this.viewport || !this.track || this.cards.length === 0) return;
    this.nav = this.querySelector('[carousel-nav]');
    this.prev = this.querySelector('[carousel-prev]');
    this.next = this.querySelector('[carousel-next]');
    this.current = this.querySelector('[carousel-current]');
    this.key = this.getAttribute('section-id');

    this.#events = new AbortController();
    const { signal } = this.#events;
    this.prev?.addEventListener('click', () => this.#step(-1), { signal });
    this.next?.addEventListener('click', () => this.#step(1), { signal });
    this.viewport.addEventListener('keydown', this.#onKeydown, { signal });
    this.viewport.addEventListener('focusin', this.#onFocusIn, { signal });
    this.viewport.addEventListener('pointerdown', this.#onPointerDown, { signal });
    this.viewport.addEventListener('click', this.#onClick, { capture: true, signal });
    this.viewport.addEventListener('dragstart', (event) => event.preventDefault(), { signal });
    window.addEventListener('pointerup', this.#onPointerUp, { signal });
    window.addEventListener('pointercancel', this.#onPointerCancel, { signal });
    // A focused element can still nudge a clipped box in older engines; undo it.
    this.viewport.addEventListener('scroll', () => this.viewport.scrollTo(0, 0), { signal });
    document.addEventListener('shopify:block:select', this.#onBlockSelect, { signal });

    this.#resize = new ResizeObserver(this.#onResize);
    this.#resize.observe(this.viewport);
    this.#index = (window.Shopify?.designMode && saved.get(this.key)) || 0;
    this.#measure();
    this.#render(false);
    // Text heights change when the theme fonts arrive.
    document.fonts?.ready.then(() => this.isConnected && this.#render(false));
  }

  disconnectedCallback() {
    this.#events?.abort();
    this.#events = null;
    this.#resize?.disconnect();
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }

  get #zigzag() {
    return this.getAttribute('layout') === 'zigzag';
  }

  /** Sizes come from the CSS custom properties, so breakpoints live in CSS only. */
  #measure() {
    const style = getComputedStyle(this);
    const big = Number.parseFloat(style.getPropertyValue('--big-w')) || 1;
    const small = Number.parseFloat(style.getPropertyValue('--small-w')) || big;
    const gap = Number.parseFloat(style.getPropertyValue('--gap')) || 0;
    const step = (this.#zigzag ? small : big) + gap;
    const width = this.viewport.clientWidth - this.#padding;
    this.#visible = Math.max(1, 1 + Math.floor((width - (big + gap)) / step + FIT));
    this.#max = Math.max(0, this.cards.length - this.#visible);
    this.#index = Math.min(this.#index, this.#max);
  }

  get #padding() {
    const style = getComputedStyle(this.viewport);
    return Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight);
  }

  #onResize = () => {
    if (this.#frame) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      this.#measure();
      this.#render(false);
    });
  };

  #step(direction) {
    this.goTo(this.#index + direction);
  }

  goTo(index, animate = true) {
    const next = Math.min(Math.max(index, 0), this.#max);
    if (next === this.#index) return;
    this.#index = next;
    this.#render(animate);
    announce(this.getAttribute('status-text')?.replace('[index]', String(next + 1)) ?? '');
  }

  #render(animate) {
    if (!animate) this.setAttribute('instant', '');
    this.track.style.setProperty('--index', String(this.#index));
    this.cards.forEach((card, i) => {
      const pos = i - this.#index;
      card.toggleAttribute('lead', pos === 0);
      // Cards past the last stop never lead, so they show their text once the row reaches its end.
      card.toggleAttribute('reveal', this.#zigzag && this.#index === this.#max && i > this.#max);
      if (pos > 0) card.setAttribute('zig', pos % 2 ? '1' : '2');
      else card.removeAttribute('zig');
      // Cards scrolled past leave the tab order and the accessibility tree.
      card.inert = pos < 0;
    });
    if (this.current) this.current.textContent = String(this.#index + 1).padStart(2, '0');
    this.prev?.setAttribute('aria-disabled', String(this.#index <= 0));
    this.next?.setAttribute('aria-disabled', String(this.#index >= this.#max));
    if (this.nav) this.nav.hidden = this.#max === 0;
    if (window.Shopify?.designMode) saved.set(this.key, this.#index);
    if (!animate) {
      this.#reserve();
      // Two frames: the first paints the new position, the second restores the transitions.
      requestAnimationFrame(() => requestAnimationFrame(() => this.removeAttribute('instant')));
    }
  }

  /** Zigzag: keeps room under the row for revealed text, so reaching the end doesn't change its height. */
  #reserve() {
    if (!this.#zigzag) return;
    const style = getComputedStyle(this);
    const offsets = [style.getPropertyValue('--z2'), style.getPropertyValue('--z1')].map(
      (v) => Number.parseFloat(v) || 0,
    );
    const tail = this.cards.slice(this.#max + 1);
    const shown = tail.map((card) => card.hasAttribute('reveal'));
    for (const card of tail) card.setAttribute('reveal', '');
    const height = tail.reduce((max, card, i) => Math.max(max, card.offsetHeight + offsets[(i + 1) % 2]), 0);
    tail.forEach((card, i) => {
      card.toggleAttribute('reveal', shown[i]);
    });
    this.track.style.setProperty('--reserve', `${Math.ceil(height)}px`);
  }

  get #direction() {
    return getComputedStyle(this).direction === 'rtl' ? -1 : 1;
  }

  #onKeydown = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    this.#step((event.key === 'ArrowLeft' ? -1 : 1) * this.#direction);
  };

  /** Keyboard focus on a card out of view (or, in zigzag, not in the lead) brings it forward. */
  #onFocusIn = (event) => {
    if (!event.target.matches(':focus-visible')) return;
    const index = this.cards.findIndex((card) => card.contains(event.target));
    if (index < 0) return;
    const inView = index >= this.#index && index < this.#index + this.#visible;
    if (this.#zigzag ? index !== this.#index : !inView) this.goTo(index);
  };

  #onPointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    this.#startX = event.clientX;
    this.#swiped = false;
  };

  #onPointerUp = (event) => {
    if (this.#startX === null) return;
    const delta = event.clientX - this.#startX;
    this.#startX = null;
    if (Math.abs(delta) <= SWIPE) return;
    this.#swiped = true;
    this.#step(-Math.sign(delta) * this.#direction);
  };

  #onPointerCancel = () => {
    this.#startX = null;
  };

  /** A drag that moved the row shouldn't also follow the card link it started on. */
  #onClick = (event) => {
    if (!this.#swiped) return;
    this.#swiped = false;
    event.preventDefault();
    event.stopPropagation();
  };

  #onBlockSelect = (event) => {
    const index = this.cards.findIndex((card) => card === event.target || card.contains(event.target));
    if (index < 0) return;
    this.#measure();
    this.goTo(index, !event.detail?.load);
  };
}

if (!customElements.get('card-carousel')) customElements.define('card-carousel', CardCarousel);
