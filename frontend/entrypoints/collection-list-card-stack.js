/* Must match the pinned-layout query in section-collection-list-card-stack.scss. */
const PINNED = '(prefers-reduced-motion: no-preference) and (height >= 500px)';
const MAX_PEEK = 3;

/* Sideways shift of the background lines, in ems so it keeps pace with the type size. */
const DRIFT_START = -0.441;
const DRIFT_PER_CARD = 0.515;

/* Space kept between the collection name and the panel edge, in pixels. */
const NAME_MARGIN = 16;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/** Collection cards that stack as the page scrolls. The page scrolls natively; this only positions the cards. */
class CardStack extends HTMLElement {
  #listeners = null;
  #visibility = null;
  #resize = null;
  #frame = 0;
  #inView = false;
  #front = 0;
  #step = 1;
  #pinTop = 0;
  #nameRange = null;
  #nameSize = 0;

  connectedCallback() {
    this.track = this.querySelector('[stack-track]');
    this.panel = this.querySelector('[stack-panel]');
    this.cards = [...this.querySelectorAll('[stack-card]')];
    if (!this.track || !this.panel || this.cards.length === 0) return;
    this.bars = [...this.querySelectorAll('[stack-bar]')];
    this.lines = [...this.querySelectorAll('[drift-line]')];
    this.nameLine = this.querySelector('[name-line]');
    this.swaps = [...this.querySelectorAll('[swap-item]')];
    this.current = this.querySelector('[stack-current]');
    this.flow = getComputedStyle(this).direction === 'rtl' ? -1 : 1;

    this.#listeners = new AbortController();
    const { signal } = this.#listeners;
    this.query = window.matchMedia(PINNED);
    this.query.addEventListener('change', this.#onModeChange, { signal });
    window.addEventListener('scroll', this.#requestUpdate, { passive: true, signal });
    this.addEventListener('focusin', this.#onFocusIn, { signal });
    this.addEventListener('shopify:block:select', this.#onBlockSelect, { signal });

    this.#visibility = new IntersectionObserver(([entry]) => {
      this.#inView = entry.isIntersecting;
      this.toggleAttribute('in-view', this.#inView);
      // Also runs on the way out, so a fast jump past the section settles the last card.
      this.#schedule();
    });
    this.#visibility.observe(this.track);
    this.#resize = new ResizeObserver(() => this.#measure());
    this.#resize.observe(this.track);
    this.#resize.observe(this.panel);
    this.#measure();
    // The name's width changes when the display font arrives.
    document.fonts?.ready.then(() => this.isConnected && this.#measure());
  }

  disconnectedCallback() {
    this.#listeners?.abort();
    this.#visibility?.disconnect();
    this.#resize?.disconnect();
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }

  #measure() {
    if (!this.query.matches) {
      this.#reset();
      return;
    }
    this.#pinTop = Number.parseFloat(getComputedStyle(this.panel).top) || 0;
    const travel = this.track.offsetHeight - this.panel.offsetHeight;
    this.#step = Math.max(1, travel / Math.max(1, this.cards.length - 1));
    this.#fitName();
    this.#render();
  }

  /** Finds how far the top line may shift with the collection name still in view; shrinks names that can't fit. */
  #fitName() {
    const name = this.nameLine?.querySelector('[swap-item][active]');
    if (!name) return;
    this.nameLine.style.removeProperty('--fit');
    const room = this.panel.clientWidth - NAME_MARGIN * 2;
    if (name.offsetWidth > room) this.nameLine.style.setProperty('--fit', (room / (name.offsetWidth + 1)).toFixed(4));
    this.#nameSize = Number.parseFloat(getComputedStyle(this.nameLine).fontSize);
    const min = NAME_MARGIN - name.offsetLeft;
    this.#nameRange = [min, Math.max(min, min + room - name.offsetWidth)];
  }

  #onModeChange = () => this.#measure();

  #requestUpdate = () => {
    if (this.#inView) this.#schedule();
  };

  #schedule() {
    if (this.#frame) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      if (this.query.matches) this.#render();
    });
  }

  #render() {
    const last = this.cards.length - 1;
    const scrolled = this.#pinTop - this.track.getBoundingClientRect().top;
    const p = clamp(scrolled / this.#step, 0, last);

    this.cards.forEach((card, i) => {
      const arrival = i === 0 ? 1 : clamp(p - (i - 1), 0, 1);
      const away = (1 - arrival) ** 3;
      const depth = Math.max(0, p - i);
      const peek = Math.min(depth, MAX_PEEK);
      const offset = `calc(var(--travel) * ${away.toFixed(4)} - var(--peek) * ${peek.toFixed(4)})`;
      card.style.transform = `translate(-50%, -50%) translateY(${offset}) scale(${(1 - peek * 0.05).toFixed(4)})`;
      card.style.filter = peek > 0 ? `brightness(${(1 - peek * 0.07).toFixed(4)})` : '';
      card.style.opacity = depth > MAX_PEEK + 0.2 ? '0' : '';
    });

    this.#setFront(Math.min(last, Math.floor(p + 0.5)));
    for (const line of this.lines) {
      if (line === this.nameLine) continue;
      const shift = (DRIFT_START + p * DRIFT_PER_CARD) * Number(line.getAttribute('drift-line')) * this.flow;
      line.style.transform = `translateX(${shift.toFixed(4)}em)`;
    }
    if (this.nameLine && this.#nameRange) {
      const drift = this.nameLine.hasAttribute('drift-line') ? DRIFT_START + p * DRIFT_PER_CARD : 0;
      const shift = clamp(-drift * this.flow * this.#nameSize, ...this.#nameRange);
      this.nameLine.style.transform = `translateX(${shift.toFixed(2)}px)`;
    }
  }

  #setFront(index) {
    if (index === this.#front) return;
    this.#front = index;
    // Set on the first change, so the opening words don't animate on load.
    this.setAttribute('swapped', '');
    for (const item of this.swaps) {
      item.toggleAttribute('active', Number(item.getAttribute('swap-item')) === index);
    }
    this.#fitName();
    this.bars.forEach((bar, i) => {
      bar.toggleAttribute('front', i === index);
      bar.toggleAttribute('reached', i <= index);
    });
    if (this.current) this.current.textContent = String(index + 1).padStart(2, '0');
  }

  /** Plain grid: drop everything the scroll position set. */
  #reset() {
    for (const card of this.cards) {
      for (const property of ['transform', 'filter', 'opacity']) card.style.removeProperty(property);
    }
    for (const line of this.lines) line.style.removeProperty('transform');
    this.nameLine?.style.removeProperty('transform');
  }

  /** Scrolls the page to the point where a card has just landed on the stack. */
  #goTo(index, behavior = 'auto') {
    const top = this.track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top - this.#pinTop + index * this.#step, behavior });
  }

  #onFocusIn = (event) => {
    const index = this.cards.indexOf(event.target.closest('[stack-card]'));
    // Keyboard only: scrolling under a mouse press would move the card and lose the click.
    if (index < 0 || !this.query.matches || !event.target.matches(':focus-visible')) return;
    // Unclamped, so a card focused before the panel pins still brings the stack into place.
    const position = (this.#pinTop - this.track.getBoundingClientRect().top) / this.#step;
    if (Math.abs(position - index) < 0.05) return;
    requestAnimationFrame(() => this.#goTo(index));
  };

  #onBlockSelect = (event) => {
    const index = this.cards.indexOf(event.target);
    if (index < 0) return;
    if (!this.query.matches) {
      event.target.scrollIntoView({ block: 'center' });
      return;
    }
    this.#measure();
    requestAnimationFrame(() => this.#goTo(index, event.detail?.load ? 'auto' : 'smooth'));
  };
}

if (!customElements.get('card-stack')) customElements.define('card-stack', CardStack);
