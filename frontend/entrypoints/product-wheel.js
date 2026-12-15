/** Products on a wheel: turned by dragging the stage or dial, clicking a product, or the range input. */
class ProductWheel extends HTMLElement {
  #position = 0;
  #active = 0;
  #listeners = null;

  connectedCallback() {
    this.stage = this.querySelector('[wheel-stage]');
    this.items = [...this.querySelectorAll('[wheel-item]')];
    this.dial = this.querySelector('[wheel-dial]');
    this.range = this.querySelector('[wheel-range]');
    if (!this.stage || this.items.length < 2) return;

    this.#listeners = new AbortController();
    const { signal } = this.#listeners;
    this.#draggable(this.stage, () => this.stage.clientWidth / 4, signal);
    if (this.dial) this.#draggable(this.dial, () => this.dial.clientWidth / 4, signal);
    this.stage.addEventListener('click', this.#onStageClick, { signal });
    this.dial?.addEventListener('click', this.#onDialClick, { signal });
    this.range?.addEventListener('input', () => this.goTo(Number(this.range.value)), { signal });
    this.#render();
  }

  disconnectedCallback() {
    this.#listeners?.abort();
  }

  get #endless() {
    return this.hasAttribute('endless');
  }

  get #flow() {
    return getComputedStyle(this).direction === 'rtl' ? -1 : 1;
  }

  /** Turns to a product by the shortest way round. */
  goTo(index) {
    this.#turnTo(Math.round(this.#position) + this.#shortest(index - Math.round(this.#position)));
  }

  #turnTo(position) {
    this.#position = this.#endless ? position : Math.min(Math.max(position, 0), this.items.length - 1);
    this.#render();
  }

  #shortest(offset) {
    if (!this.#endless) return offset;
    const count = this.items.length;
    return offset - count * Math.round(offset / count);
  }

  #render() {
    const count = this.items.length;
    this.items.forEach((item, i) => {
      const offset = this.#shortest(i - this.#position);
      const previous = Number(item.style.getPropertyValue('--offset'));
      item.toggleAttribute('wrapping', Math.abs(offset - previous) > count / 2);
      item.style.setProperty('--offset', offset.toFixed(4));
      item.style.zIndex = String(Math.round(count - Math.abs(offset)));
    });
    this.dial?.style.setProperty('--turn', this.#position.toFixed(4));
    this.#activate(((Math.round(this.#position) % count) + count) % count);
  }

  #activate(index) {
    this.#active = index;
    this.items.forEach((item, i) => {
      item.toggleAttribute('active', i === index);
      if (i === index) item.removeAttribute('aria-hidden');
      else item.setAttribute('aria-hidden', 'true');
    });
    for (const panel of this.querySelectorAll('[wheel-panel]')) {
      panel.toggleAttribute('active', Number(panel.getAttribute('wheel-panel')) === index);
    }
    if (!this.range) return;
    this.range.value = String(index);
    this.range.setAttribute('aria-valuetext', this.items[index].getAttribute('item-label'));
  }

  #draggable(surface, stepWidth, signal) {
    let start = null;

    const onEnd = () => {
      if (!start) return;
      const { dragging } = start;
      start = null;
      if (!dragging) return;
      surface.removeAttribute('dragging');
      this.#turnTo(Math.round(this.#position));
      // Swallow the click that follows a drag, so it does not select a product.
      const squelch = (event) => event.stopImmediatePropagation();
      surface.addEventListener('click', squelch, { capture: true, once: true });
      setTimeout(() => surface.removeEventListener('click', squelch, { capture: true }), 0);
    };

    surface.addEventListener('dragstart', (event) => event.preventDefault(), { signal });
    // Safari ignores unprefixed user-select, so a drag would highlight the product text.
    surface.addEventListener('selectstart', (event) => event.preventDefault(), { signal });
    surface.addEventListener(
      'pointerdown',
      (event) => {
        if (event.button !== 0 || !event.isPrimary) return;
        start = { x: event.clientX, position: Math.round(this.#position), dragging: false };
      },
      { signal },
    );
    surface.addEventListener(
      'pointermove',
      (event) => {
        if (!start) return;
        // The button was released outside the surface before the drag began.
        if (event.buttons === 0) {
          onEnd();
          return;
        }
        const delta = event.clientX - start.x;
        if (!start.dragging && Math.abs(delta) > 4) {
          start.dragging = true;
          surface.setPointerCapture(event.pointerId);
          surface.setAttribute('dragging', '');
        }
        if (start.dragging) this.#turnTo(start.position - (delta / stepWidth()) * this.#flow);
      },
      { signal },
    );
    surface.addEventListener('pointerup', onEnd, { signal });
    surface.addEventListener('pointercancel', onEnd, { signal });
  }

  #onStageClick = (event) => {
    const index = this.items.indexOf(event.target.closest('[wheel-item]'));
    // Products further than this are faded out, but still catch the pointer.
    if (index < 0 || Math.abs(this.#shortest(index - this.#position)) > 2) return;
    if (index !== this.#active) {
      this.goTo(index);
      return;
    }
    // Focus first, so closing quick view returns focus to the link.
    const link = this.querySelector('[wheel-panel][active] [wheel-link]');
    link?.focus({ preventScroll: true });
    link?.click();
  };

  /** A click on either half of the dial turns one product that way, so dragging is never required. */
  #onDialClick = (event) => {
    const { left, width } = this.dial.getBoundingClientRect();
    const side = event.clientX < left + width / 2 ? -1 : 1;
    this.#turnTo(Math.round(this.#position) + side * this.#flow);
  };
}

if (!customElements.get('product-wheel')) customElements.define('product-wheel', ProductWheel);
