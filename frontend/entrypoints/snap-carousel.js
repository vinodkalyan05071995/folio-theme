import { debounce, dragToScroll, prefersReducedMotion } from '@theme';

/** Scroll-snap carousel of fixed-width items with prev/next, bar pagination, drag and arrow keys. */
class SnapCarousel extends HTMLElement {
  #index = 0;

  connectedCallback() {
    this.track = this.querySelector('[carousel-track]');
    this.items = [...this.querySelectorAll('[carousel-item]')];
    this.dots = [...this.querySelectorAll('[carousel-dot]')];
    this.prev = this.querySelector('[carousel-prev]');
    this.next = this.querySelector('[carousel-next]');
    if (!this.track || this.items.length === 0) return;

    dragToScroll(this.track);
    this.prev?.addEventListener('click', () => this.goTo(this.#index - 1));
    this.next?.addEventListener('click', () => this.goTo(this.#index + 1));
    for (const dot of this.dots) {
      dot.addEventListener('click', () => this.goTo(Number(dot.getAttribute('carousel-dot'))));
    }
    this.track.addEventListener('scroll', this.#onScroll, { passive: true });
    this.track.addEventListener('keydown', this.#onKeydown);
    document.addEventListener('shopify:block:select', this.#onBlockSelect);
    this.#sync();
  }

  disconnectedCallback() {
    document.removeEventListener('shopify:block:select', this.#onBlockSelect);
  }

  goTo(index) {
    this.#index = Math.min(Math.max(index, 0), this.items.length - 1);
    const item = this.items[this.#index];
    const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
    // Measured, not offsetLeft, so RTL tracks (negative scrollLeft) land on the right item.
    const left = item.getBoundingClientRect().left - this.track.getBoundingClientRect().left + this.track.scrollLeft;
    this.track.scrollTo({ left, behavior });
    this.#sync();
  }

  #step() {
    const gap = parseFloat(getComputedStyle(this.track).columnGap) || 0;
    return (this.items[0]?.offsetWidth || this.track.clientWidth) + gap;
  }

  #onScroll = debounce(() => {
    const next = Math.min(Math.round(Math.abs(this.track.scrollLeft) / this.#step()), this.items.length - 1);
    if (next !== this.#index) {
      this.#index = next;
      this.#sync();
    }
  }, 80);

  #onKeydown = (event) => {
    if (event.target !== this.track) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const rtl = getComputedStyle(this.track).direction === 'rtl' ? -1 : 1;
    this.goTo(this.#index + (event.key === 'ArrowLeft' ? -1 : 1) * rtl);
  };

  #sync() {
    this.prev?.setAttribute('aria-disabled', String(this.#index <= 0));
    this.next?.setAttribute('aria-disabled', String(this.#index >= this.items.length - 1));
    this.dots.forEach((dot, i) => {
      if (i === this.#index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    this.#revealDot();
  }

  /** Keeps the current dot in view when the pagination itself scrolls, without moving the page. */
  #revealDot() {
    const strip = this.querySelector('[carousel-dots]');
    const dot = this.dots[this.#index];
    if (!strip || !dot || strip.scrollWidth <= strip.clientWidth) return;
    const inset = (strip.clientWidth - dot.offsetWidth) / 2;
    const left = strip.scrollLeft + dot.getBoundingClientRect().left - strip.getBoundingClientRect().left - inset;
    strip.scrollTo({ left, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  #onBlockSelect = (event) => {
    const index = this.items.indexOf(event.target.closest?.('[carousel-item]') || event.target);
    if (index >= 0) this.goTo(index);
  };
}

if (!customElements.get('snap-carousel')) customElements.define('snap-carousel', SnapCarousel);
