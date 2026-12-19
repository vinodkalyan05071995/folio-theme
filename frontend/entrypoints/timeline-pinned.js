import { prefersReducedMotion } from '@theme';

const DIGIT = /^\d$/;

/**
 * Pinned timeline (Pinned year and Pinned image): a sticky tile shows the milestone nearest the
 * `line` point of the viewport, --progress follows scroll, and the label rolls when lengths match.
 */
class TimelinePinned extends HTMLElement {
  #events = null;
  #observer = null;
  #ticking = false;
  #index = 0;
  #label = '';
  #scheme = null;

  connectedCallback() {
    this.items = [...this.querySelectorAll('[pinned-item]')];
    this.tile = this.querySelector('[pinned-tile]');
    this.poster = this.querySelector('[pinned-poster]');
    this.counter = this.querySelector('[pinned-count]');
    this.stops = [...this.querySelectorAll('[pinned-stop]')];
    this.pics = this.querySelector('[pinned-pics]');
    if (!this.tile || !this.poster || this.items.length === 0) return;
    this.#collectMedia();

    this.#events = new AbortController();
    const { signal } = this.#events;
    // Unknown until the first update, which paints without animation; a moved element may hold any state.
    this.#index = -1;
    this.#label = '';
    this.#scheme = this.tile.className.split(' ').find((name) => name.startsWith('color-')) ?? null;

    this.stops.forEach((stop, i) => {
      stop.addEventListener(
        'click',
        (event) => {
          event.preventDefault();
          this.goTo(i);
        },
        { signal },
      );
    });
    document.addEventListener('shopify:block:select', this.#onBlockSelect, { signal });
    window.addEventListener('resize', this.#request, { passive: true, signal });

    // Follow the page scroll only while the timeline is near the viewport.
    this.#observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          window.addEventListener('scroll', this.#request, { passive: true, signal });
          this.#update();
        } else {
          window.removeEventListener('scroll', this.#request);
        }
      },
      { rootMargin: '50% 0px' },
    );
    this.#observer.observe(this);
    this.#update();
  }

  disconnectedCallback() {
    this.#events?.abort();
    this.#events = null;
    this.#observer?.disconnect();
    this.#observer = null;
    window.removeEventListener('scroll', this.#request);
  }

  goTo(index) {
    const item = this.items[index];
    if (!item) return;
    item.focus({ preventScroll: true });
    item.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  #request = () => {
    if (this.#ticking) return;
    this.#ticking = true;
    requestAnimationFrame(() => {
      this.#ticking = false;
      this.#update();
    });
  };

  /** Pinned image: each milestone's image moves into the shared stage; without the script it stays in the list. */
  #collectMedia() {
    if (!this.pics) return;
    this.items.forEach((item, i) => {
      const media = item.querySelector('[pinned-media]');
      if (!media) return;
      media.setAttribute('pinned-media', String(i));
      this.pics.append(media);
    });
    this.media = [...this.pics.querySelectorAll('[pinned-media]')];
  }

  #update() {
    const line = window.innerHeight * (Number(this.getAttribute('line')) || 0.5);
    const tops = this.items.map((item) => item.getBoundingClientRect().top);
    const last = this.items.length - 1;
    let index = 0;
    tops.forEach((top, i) => {
      if (top <= line) index = i;
    });
    let fraction = 0;
    if (index < last) {
      const span = tops[index + 1] - tops[index] || 1;
      fraction = Math.min(Math.max((line - tops[index]) / span, 0), 1);
    }
    // At the foot of the page a short last milestone may never reach the middle.
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (atEnd && this.getBoundingClientRect().bottom <= window.innerHeight) {
      index = last;
      fraction = 0;
    }
    this.style.setProperty('--progress', last > 0 ? ((index + fraction) / last).toFixed(4) : '0');
    this.#setIndex(index);
  }

  #setIndex(index) {
    if (index === this.#index) return;
    const first = this.#index < 0;
    const forward = index > this.#index;
    this.#index = index;
    const item = this.items[index];

    const scheme = `color-${item.getAttribute('timeline-scheme')}`;
    if (scheme !== this.#scheme) {
      if (this.#scheme) this.tile.classList.remove(this.#scheme);
      this.tile.classList.add(scheme);
      this.#scheme = scheme;
    }

    this.poster.setAttribute('label-size', item.getAttribute('timeline-size') || 'long');
    this.#showLabel(item.getAttribute('timeline-label') || String(index + 1), forward, first);

    const template = this.getAttribute('count-template');
    if (this.counter && template) this.counter.textContent = template.replace('[n]', String(index + 1));
    this.items.forEach((el, i) => {
      el.toggleAttribute('current', i === index);
    });
    this.media?.forEach((el) => {
      el.toggleAttribute('current', el.getAttribute('pinned-media') === String(index));
    });
    this.stops.forEach((stop, i) => {
      if (i === index) stop.setAttribute('aria-current', 'step');
      else stop.removeAttribute('aria-current');
      stop.toggleAttribute('passed', i < index);
    });
  }

  /** Same-length labels roll per character, like a counter; anything else swaps with a short slide. */
  #showLabel(next, forward, instant = false) {
    const previous = [...this.#label];
    const chars = [...next];
    this.#label = next;
    const calm = instant || prefersReducedMotion();
    const canRoll =
      !calm && chars.length === previous.length && chars.every((char, i) => (char === ' ') === (previous[i] === ' '));

    if (!canRoll) {
      this.poster.textContent = next;
      this.poster.removeAttribute('swap');
      if (calm) return;
      void this.poster.offsetWidth;
      this.poster.setAttribute('swap', forward ? 'up' : 'down');
      return;
    }

    const strips = [];
    const fragment = document.createDocumentFragment();
    let word = null;
    chars.forEach((char, i) => {
      if (char === ' ') {
        fragment.append(' ');
        word = null;
        return;
      }
      if (!word) {
        word = document.createElement('span');
        word.className = 'timeline-roll__word';
        fragment.append(word);
      }
      const from = previous[i];
      let glyphs = [char];
      let start = 0;
      let end = 0;
      if (from !== char && DIGIT.test(from) && DIGIT.test(char)) {
        glyphs = [...'0123456789'];
        start = Number(from);
        end = Number(char);
      } else if (from !== char) {
        glyphs = forward ? [from, char] : [char, from];
        start = forward ? 0 : 1;
        end = forward ? 1 : 0;
      }
      const cell = document.createElement('span');
      cell.className = 'timeline-roll';
      const strip = document.createElement('span');
      strip.className = 'timeline-roll__strip';
      strip.style.setProperty('--at', start);
      cell.style.setProperty('--step', i);
      for (const glyph of glyphs) {
        const span = document.createElement('span');
        span.textContent = glyph;
        strip.append(span);
      }
      cell.append(strip);
      word.append(cell);
      if (glyphs.length > 1) strips.push({ cell, strip, start, end });
    });

    this.poster.removeAttribute('swap');
    this.poster.replaceChildren(fragment);
    // Glyphs differ in width, so each cell tweens from the old glyph's width to the new one's.
    const widths = strips.map(({ strip, start, end }) => [
      strip.children[start].offsetWidth,
      strip.children[end].offsetWidth,
    ]);
    strips.forEach(({ cell }, i) => {
      cell.style.width = `${widths[i][0]}px`;
    });
    void this.poster.offsetWidth;
    strips.forEach(({ cell, strip, end }, i) => {
      strip.style.setProperty('--at', end);
      cell.style.width = `${widths[i][1]}px`;
    });
  }

  #onBlockSelect = (event) => {
    const index = this.items.findIndex((item) => item === event.target || item.contains(event.target));
    if (index < 0) return;
    this.items[index].scrollIntoView({ block: 'start', behavior: 'auto' });
  };
}

if (!customElements.get('timeline-pinned')) customElements.define('timeline-pinned', TimelinePinned);
