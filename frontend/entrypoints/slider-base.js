import { debounce, dragToScroll, prefersReducedMotion } from '@theme';

/**
 * Shared slider core: active index, prev/next, dots, drag, swipe, arrow keys, RTL and editor
 * selection. Use it as <slider-base>, or extend it:
 *   static hooks  - rename the attributes it looks for
 *   onInit()      - once the parts are found; pass `this.signal` to listeners so they clean up
 *   onChange(i, previous) - on first paint (previous is null) and on every move
 *   onDestroy()   - when the element leaves the page
 * Attributes: `loop` wraps at the ends, `transition="fade"` stacks items instead of scrolling.
 */
export class SliderBase extends HTMLElement {
  static hooks = {
    track: 'slider-track',
    item: 'slider-item',
    prev: 'slider-prev',
    next: 'slider-next',
    dot: 'slider-dot',
    dots: 'slider-dots',
  };

  #index = 0;
  #target = null;
  #events = null;
  #dragReady = false;

  onInit() {}

  onChange(_index, _previous) {}

  onDestroy() {}

  get index() {
    return this.#index;
  }

  get activeItem() {
    return this.items[this.#index];
  }

  get loop() {
    return this.hasAttribute('loop');
  }

  get fade() {
    return this.getAttribute('transition') === 'fade';
  }

  /** Aborts when the element disconnects. */
  get signal() {
    return this.#events?.signal;
  }

  connectedCallback() {
    const hooks = { ...SliderBase.hooks, ...this.constructor.hooks };
    this.track = this.querySelector(`[${hooks.track}]`);
    this.items = [...this.querySelectorAll(`[${hooks.item}]`)];
    this.dots = [...this.querySelectorAll(`[${hooks.dot}]`)];
    this.dotStrip = this.querySelector(`[${hooks.dots}]`);
    this.prev = this.querySelector(`[${hooks.prev}]`);
    this.next = this.querySelector(`[${hooks.next}]`);
    if (!this.track || this.items.length === 0) return;

    this.#events = new AbortController();
    const { signal } = this;
    this.prev?.addEventListener('click', () => this.goTo(this.#index - 1), { signal });
    this.next?.addEventListener('click', () => this.goTo(this.#index + 1), { signal });
    this.dots.forEach((dot, i) => {
      dot.addEventListener('click', () => this.goTo(i), { signal });
    });
    this.track.addEventListener('keydown', this.#onKeydown, { signal });
    document.addEventListener('shopify:block:select', this.#onBlockSelect, { signal });

    if (this.fade) {
      this.#listenForSwipe();
    } else {
      this.track.addEventListener('scroll', this.#onScroll, { passive: true, signal });
      for (const type of ['pointerdown', 'touchstart', 'wheel']) {
        this.track.addEventListener(type, this.#releaseTarget, { passive: true, signal });
      }
      if (!this.#dragReady) dragToScroll(this.track);
      this.#dragReady = true;
    }

    this.onInit();
    this.#render(null);
  }

  disconnectedCallback() {
    if (!this.#events) return;
    this.#events.abort();
    this.#events = null;
    this.onDestroy();
  }

  goTo(index) {
    const count = this.items.length;
    const next = this.loop ? (index + count) % count : Math.min(Math.max(index, 0), count - 1);
    if (!this.fade) {
      this.#target = next;
      // Measured, not offsetLeft, so RTL tracks (negative scrollLeft) land on the right item.
      const left =
        this.items[next].getBoundingClientRect().left - this.track.getBoundingClientRect().left + this.track.scrollLeft;
      this.track.scrollTo({ left, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
    this.#setIndex(next);
  }

  #setIndex(index) {
    if (index === this.#index) return;
    const previous = this.#index;
    this.#index = index;
    this.#render(previous);
    this.dispatchEvent(new CustomEvent('slider:change', { bubbles: true, detail: { index, previous } }));
  }

  #render(previous) {
    this.items.forEach((item, i) => {
      item.toggleAttribute('active', i === this.#index);
    });
    this.dots.forEach((dot, i) => {
      if (i === this.#index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    if (!this.loop) {
      this.prev?.setAttribute('aria-disabled', String(this.#index <= 0));
      this.next?.setAttribute('aria-disabled', String(this.#index >= this.items.length - 1));
    }
    this.#revealDot();
    this.onChange(this.#index, previous);
  }

  /** Keeps the current dot in view when the pagination itself scrolls, without moving the page. */
  #revealDot() {
    const strip = this.dotStrip;
    const dot = this.dots[this.#index];
    if (!strip || !dot || strip.scrollWidth <= strip.clientWidth) return;
    const inset = (strip.clientWidth - dot.offsetWidth) / 2;
    const left = strip.scrollLeft + dot.getBoundingClientRect().left - strip.getBoundingClientRect().left - inset;
    strip.scrollTo({ left, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  get #direction() {
    return getComputedStyle(this.track).direction === 'rtl' ? -1 : 1;
  }

  #onScroll = debounce(() => {
    const gap = parseFloat(getComputedStyle(this.track).columnGap) || 0;
    const step = (this.items[0].offsetWidth || this.track.clientWidth || 1) + gap;
    const index = Math.min(Math.round(Math.abs(this.track.scrollLeft) / step), this.items.length - 1);
    // Mid-way through goTo() the position is stale; only a shopper's own scroll changes the index.
    if (this.#target !== null) {
      if (index === this.#target) this.#target = null;
      return;
    }
    this.#setIndex(index);
  }, 80);

  #releaseTarget = () => {
    this.#target = null;
  };

  #onKeydown = (event) => {
    if (event.target !== this.track) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    this.goTo(this.#index + (event.key === 'ArrowLeft' ? -1 : 1) * this.#direction);
  };

  #onBlockSelect = (event) => {
    const index = this.items.findIndex((item) => item === event.target || item.contains(event.target));
    if (index >= 0) this.goTo(index);
  };

  /** Faded items are stacked, so there is nothing to scroll: read the swipe instead. */
  #listenForSwipe() {
    const { signal } = this;
    let startX = null;
    this.track.addEventListener(
      'pointerdown',
      (event) => {
        startX = event.pointerType === 'mouse' ? null : event.clientX;
      },
      { signal },
    );
    this.track.addEventListener(
      'pointercancel',
      () => {
        startX = null;
      },
      { signal },
    );
    this.track.addEventListener(
      'pointerup',
      (event) => {
        if (startX === null) return;
        const delta = event.clientX - startX;
        startX = null;
        if (Math.abs(delta) >= 40) this.goTo(this.#index - Math.sign(delta) * this.#direction);
      },
      { signal },
    );
  }
}

if (!customElements.get('slider-base')) customElements.define('slider-base', SliderBase);
