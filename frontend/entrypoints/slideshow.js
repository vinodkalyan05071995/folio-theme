import { debounce, dragToScroll, prefersReducedMotion } from '@theme';

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

/** Accessible scroll-snap slideshow with optional autoplay. */
class SlideShow extends HTMLElement {
  #index = 0;
  #timer = null;
  #paused = false;
  #hovering = false;
  #focused = false;

  connectedCallback() {
    this.track = this.querySelector('[slides-track]');
    this.slides = [...this.querySelectorAll('[slide]')];
    this.dots = [...this.querySelectorAll('[slide-dot]')];
    this.toggle = this.querySelector('[play-toggle]');
    if (!this.track || this.slides.length === 0) return;

    this.interval = Number(this.getAttribute('autoplay')) || 0;
    this.#paused = !this.interval || prefersReducedMotion();

    this.querySelector('[slide-prev]')?.addEventListener('click', () => this.goTo(this.#index - 1, true));
    this.querySelector('[slide-next]')?.addEventListener('click', () => this.goTo(this.#index + 1, true));
    for (const dot of this.dots) {
      dot.addEventListener('click', () => this.goTo(Number(dot.getAttribute('slide-dot')), true));
    }
    this.toggle?.addEventListener('click', () => this.#setPaused(!this.#paused));

    this.track.addEventListener('scroll', this.#onScroll, { passive: true });
    dragToScroll(this.track);
    this.addEventListener('mouseenter', () => this.#hold('hovering', true));
    this.addEventListener('mouseleave', () => this.#hold('hovering', false));
    this.addEventListener('focusin', () => this.#hold('focused', true));
    this.addEventListener('focusout', (event) => {
      if (!this.contains(event.relatedTarget)) this.#hold('focused', false);
    });

    document.addEventListener('shopify:block:select', this.#onBlockSelect);
    document.addEventListener('shopify:block:deselect', this.#onBlockDeselect);

    this.#sync();
    this.#setPaused(this.#paused);
  }

  disconnectedCallback() {
    this.#stop();
    document.removeEventListener('shopify:block:select', this.#onBlockSelect);
    document.removeEventListener('shopify:block:deselect', this.#onBlockDeselect);
  }

  goTo(index, userInitiated = false) {
    const count = this.slides.length;
    this.#index = (index + count) % count;
    const slide = this.slides[this.#index];
    const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
    // Measured, not offsetLeft, so RTL tracks (negative scrollLeft) land on the right slide.
    const left = slide.getBoundingClientRect().left - this.track.getBoundingClientRect().left + this.track.scrollLeft;
    this.track.scrollTo({ left, behavior });
    this.#sync();
    if (userInitiated) this.#restart();
  }

  #onScroll = debounce(() => {
    const width = this.track.clientWidth || 1;
    const index = Math.round(this.track.scrollLeft / width);
    const direction = getComputedStyle(this.track).direction === 'rtl' ? -1 : 1;
    const next = Math.abs(index * direction);
    if (next !== this.#index && next < this.slides.length) {
      this.#index = next;
      this.#sync();
    }
  }, 80);

  #sync() {
    this.slides.forEach((slide, i) => {
      const active = i === this.#index;
      if (active) slide.removeAttribute('aria-hidden');
      else slide.setAttribute('aria-hidden', 'true');
      for (const el of slide.querySelectorAll(FOCUSABLE)) {
        if (active) el.removeAttribute('tabindex');
        else el.setAttribute('tabindex', '-1');
      }
    });
    this.dots.forEach((dot, i) => {
      if (i === this.#index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }

  #hold(kind, value) {
    if (kind === 'hovering') this.#hovering = value;
    else this.#focused = value;
    this.#restart();
  }

  #setPaused(paused) {
    this.#paused = paused;
    if (this.toggle) {
      this.toggle.setAttribute('aria-label', this.toggle.getAttribute(paused ? 'label-play' : 'label-pause'));
      this.toggle.querySelector('[icon-pause]')?.toggleAttribute('hidden', paused);
      this.toggle.querySelector('[icon-play]')?.toggleAttribute('hidden', !paused);
    }
    this.#restart();
  }

  #restart() {
    this.#stop();
    const running = this.interval && !this.#paused && !this.#hovering && !this.#focused;
    this.track.setAttribute('aria-live', running ? 'off' : 'polite');
    this.toggleAttribute('playing', Boolean(running));
    if (running) {
      this.style.setProperty('--slide-interval', `${this.interval}ms`);
      this.#timer = setInterval(() => this.goTo(this.#index + 1), this.interval);
    }
  }

  #stop() {
    clearInterval(this.#timer);
    this.#timer = null;
  }

  #onBlockSelect = (event) => {
    const index = this.slides.indexOf(event.target.closest?.('[slide]') || event.target);
    if (index < 0) return;
    this.#hovering = true;
    this.goTo(index);
    this.#restart();
  };

  #onBlockDeselect = (event) => {
    if (!this.contains(event.target)) return;
    this.#hovering = false;
    this.#restart();
  };
}

if (!customElements.get('slide-show')) customElements.define('slide-show', SlideShow);
