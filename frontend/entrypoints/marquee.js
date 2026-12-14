import { prefersReducedMotion } from '@theme';

const MAX_BOOST = 4;

/**
 * Scrolling ticker. Clones the item group until it covers the strip, sets speed in px/s,
 * and optionally speeds up briefly while the page scrolls.
 */
class MarqueeStrip extends HTMLElement {
  #resizeObserver;
  #visibilityObserver;
  #boost = 0;
  #lastScrollY = 0;
  #frame = 0;

  connectedCallback() {
    this.track = this.querySelector('[marquee-track]');
    this.group = this.querySelector('[marquee-group]');
    this.toggle = this.querySelector('[marquee-toggle]');
    if (!this.track || !this.group) return;

    this.toggle?.addEventListener('click', () => this.#setPaused(!this.hasAttribute('paused')));
    if (prefersReducedMotion()) {
      this.#setPaused(true);
      return;
    }

    this.#resizeObserver = new ResizeObserver(() => this.#fill());
    this.#resizeObserver.observe(this);
    this.#resizeObserver.observe(this.group);

    // Hold still while the merchant edits a block in the theme editor.
    this.addEventListener('shopify:block:select', this.#onBlockSelect);
    this.addEventListener('shopify:block:deselect', this.#onBlockDeselect);

    if (this.hasAttribute('scroll-boost')) {
      this.#visibilityObserver = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          this.#lastScrollY = window.scrollY;
          window.addEventListener('scroll', this.#onScroll, { passive: true });
        } else {
          window.removeEventListener('scroll', this.#onScroll);
        }
      });
      this.#visibilityObserver.observe(this);
    }
  }

  disconnectedCallback() {
    this.#resizeObserver?.disconnect();
    this.#visibilityObserver?.disconnect();
    window.removeEventListener('scroll', this.#onScroll);
    cancelAnimationFrame(this.#frame);
  }

  get #speed() {
    return Math.max(Number(this.getAttribute('speed')) || 60, 1);
  }

  #fill() {
    const groupWidth = this.group.offsetWidth;
    if (!groupWidth) return;

    // One group must always be off-screen so the reset to 0 is invisible.
    const needed = Math.ceil(this.offsetWidth / groupWidth);
    const clones = this.track.querySelectorAll('[marquee-clone]');
    for (let i = clones.length; i < needed; i++) {
      const clone = this.group.cloneNode(true);
      clone.removeAttribute('marquee-group');
      clone.setAttribute('marquee-clone', '');
      clone.setAttribute('aria-hidden', 'true');
      clone.inert = true;
      for (const el of clone.querySelectorAll('[data-shopify-editor-block]')) {
        el.removeAttribute('data-shopify-editor-block');
      }
      this.track.append(clone);
    }

    this.style.setProperty('--marquee-shift', `-${groupWidth}px`);
    this.style.setProperty('--marquee-duration', `${groupWidth / this.#speed}s`);
  }

  #onScroll = () => {
    const delta = Math.abs(window.scrollY - this.#lastScrollY);
    this.#lastScrollY = window.scrollY;
    this.#boost = Math.min(this.#boost + delta / 40, MAX_BOOST);
    if (!this.#frame) this.#frame = requestAnimationFrame(this.#tick);
  };

  // Eases the boost back to normal speed.
  #tick = () => {
    this.#boost *= 0.92;
    if (this.#boost < 0.01) this.#boost = 0;
    const animation = this.track.getAnimations()[0];
    if (animation) animation.playbackRate = 1 + this.#boost;
    this.#frame = this.#boost ? requestAnimationFrame(this.#tick) : 0;
  };

  #onBlockSelect = () => this.toggleAttribute('paused', true);

  #onBlockDeselect = () => this.#setPaused(this.toggle?.getAttribute('aria-pressed') === 'true');

  #setPaused(paused) {
    this.toggleAttribute('paused', paused);
    if (!this.toggle) return;
    this.toggle.setAttribute('aria-pressed', String(paused));
    this.toggle.setAttribute('aria-label', this.toggle.getAttribute(paused ? 'label-play' : 'label-pause'));
    this.toggle.querySelector('[icon-pause]')?.toggleAttribute('hidden', paused);
    this.toggle.querySelector('[icon-play]')?.toggleAttribute('hidden', !paused);
  }
}

if (!customElements.get('marquee-strip')) customElements.define('marquee-strip', MarqueeStrip);
