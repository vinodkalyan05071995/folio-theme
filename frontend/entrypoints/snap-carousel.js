import { SliderBase } from './slider-base.js';

/**
 * Scroll-snap carousel of fixed-width items. Everything it does comes from the slider base, plus an
 * optional [carousel-marker] that follows the track; its [marker-dot] takes the current dot's `marker-scheme` class.
 */
class SnapCarousel extends SliderBase {
  static hooks = {
    track: 'carousel-track',
    item: 'carousel-item',
    prev: 'carousel-prev',
    next: 'carousel-next',
    dot: 'carousel-dot',
    dots: 'carousel-dots',
  };

  #marker = null;
  #dot = null;
  #scheme = null;
  #ticking = false;

  onInit() {
    this.#marker = this.querySelector('[carousel-marker]');
    this.#dot = this.#marker?.querySelector('[marker-dot]') ?? null;
    this.#scheme = this.#dot?.className.split(' ').find((name) => name.startsWith('color-')) ?? null;
    // Scroll timelines move the marker in CSS; older browsers follow the track here instead.
    if (!this.#marker || CSS.supports('animation-timeline: scroll()')) return;
    this.track.addEventListener('scroll', this.#requestFollow, { passive: true, signal: this.signal });
    window.addEventListener('resize', this.#requestFollow, { passive: true, signal: this.signal });
    this.#follow();
  }

  onChange(index) {
    const scheme = this.dots[index]?.getAttribute('marker-scheme');
    if (!this.#dot || !scheme || scheme === this.#scheme) return;
    if (this.#scheme) this.#dot.classList.remove(this.#scheme);
    this.#dot.classList.add(scheme);
    this.#scheme = scheme;
  }

  onDestroy() {
    this.#marker = null;
    this.#dot = null;
  }

  #requestFollow = () => {
    if (this.#ticking) return;
    this.#ticking = true;
    requestAnimationFrame(() => {
      this.#ticking = false;
      this.#follow();
    });
  };

  #follow() {
    if (!this.#marker) return;
    const max = this.track.scrollWidth - this.track.clientWidth;
    const progress = max > 0 ? Math.min(Math.abs(this.track.scrollLeft) / max, 1) : 0;
    this.#marker.style.setProperty('--progress', progress.toFixed(4));
  }
}

if (!customElements.get('snap-carousel')) customElements.define('snap-carousel', SnapCarousel);
