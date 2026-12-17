import { prefersReducedMotion } from '@theme';

/* One announcement at a time. Autoplay pauses on hover and focus, and never
   runs with reduced motion. */
class AnnouncementBar extends HTMLElement {
  #index = 0;
  #timer = null;

  connectedCallback() {
    this.slides = [...this.querySelectorAll('[slide]')];
    this.track = this.querySelector('[slides]');
    if (this.slides.length < 2) return;

    this.querySelector('[prev-btn]')?.addEventListener('click', this.#prev);
    this.querySelector('[next-btn]')?.addEventListener('click', this.#next);
    this.addEventListener('mouseenter', this.#stop);
    this.addEventListener('mouseleave', this.#start);
    this.addEventListener('focusin', this.#stop);
    this.addEventListener('focusout', this.#start);
    document.addEventListener('shopify:block:select', this.#onBlockSelect);

    this.#start();
  }

  disconnectedCallback() {
    this.#stop();
    document.removeEventListener('shopify:block:select', this.#onBlockSelect);
  }

  #show(index) {
    this.#index = (index + this.slides.length) % this.slides.length;
    this.slides.forEach((slide, i) => {
      slide.hidden = i !== this.#index;
    });
  }

  #prev = () => this.#show(this.#index - 1);
  #next = () => this.#show(this.#index + 1);

  #start = () => {
    if (!this.hasAttribute('autoplay') || this.#timer || prefersReducedMotion()) return;
    if (this.contains(document.activeElement)) return;
    this.track?.setAttribute('aria-live', 'off');
    const interval = Number(this.getAttribute('interval')) || 6000;
    this.#timer = setInterval(this.#next, interval);
  };

  #stop = () => {
    clearInterval(this.#timer);
    this.#timer = null;
    this.track?.setAttribute('aria-live', 'polite');
  };

  #onBlockSelect = (event) => {
    const index = this.slides.findIndex((slide) => slide.contains(event.target) || slide === event.target);
    if (index < 0) return;
    this.#stop();
    this.#show(index);
  };
}

if (!customElements.get('announcement-bar')) customElements.define('announcement-bar', AnnouncementBar);
