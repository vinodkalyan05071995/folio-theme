import { SliderBase } from './slider-base.js';

/** Scroll-snap carousel of fixed-width items. Everything it does comes from the slider base. */
class SnapCarousel extends SliderBase {
  static hooks = {
    track: 'carousel-track',
    item: 'carousel-item',
    prev: 'carousel-prev',
    next: 'carousel-next',
    dot: 'carousel-dot',
    dots: 'carousel-dots',
  };
}

if (!customElements.get('snap-carousel')) customElements.define('snap-carousel', SnapCarousel);
