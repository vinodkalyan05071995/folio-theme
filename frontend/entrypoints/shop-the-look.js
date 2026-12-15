import { cart, formatMoney, prefersReducedMotion } from '@theme';

const PLAY_INTERVAL = 4000;
const SWIPE_DISTANCE = 40;

/** Steps through looks in the ring, catwalk or queue style, and adds a look's pieces to the cart. */
class ShopTheLook extends HTMLElement {
  #position = 0;
  #timer = null;
  #listeners = null;
  #animations = [];

  connectedCallback() {
    this.stage = this.querySelector('[look-stage]');
    this.items = [...this.querySelectorAll('[look-item]')];
    this.panels = [...this.querySelectorAll('[look-panel]')];
    this.steps = [...this.querySelectorAll('[look-step]')];
    this.play = this.querySelector('[look-play]');
    if (!this.stage || this.items.length === 0) return;

    this.#listeners = new AbortController();
    const { signal } = this.#listeners;
    this.addEventListener('click', this.#onClick, { signal });
    this.addEventListener('change', this.#onChange, { signal });
    this.addEventListener('submit', this.#onSubmit, { signal });
    this.#swipe(signal);
    document.addEventListener('shopify:block:select', this.#onBlockSelect, { signal });
  }

  disconnectedCallback() {
    this.#listeners?.abort();
    this.#stop();
  }

  get #index() {
    return this.#wrap(this.#position);
  }

  #wrap(value) {
    const count = this.items.length;
    return ((value % count) + count) % count;
  }

  /** Goes to a look by the shortest way round. */
  goTo(index) {
    const count = this.items.length;
    const offset = index - this.#index;
    this.#move(offset - count * Math.round(offset / count));
  }

  #move(step) {
    if (step === 0 || this.items.length < 2) return;
    for (const animation of this.#animations) animation.cancel();
    this.#animations = [];
    this.#position += step;

    const style = getComputedStyle(this).getPropertyValue('--runway-style').trim();
    this.items.forEach((item, i) => {
      const slot = this.#wrap(i - this.#position);
      const place = (jump = false) => {
        item.toggleAttribute('jumping', jump);
        item.style.setProperty('--look-turn', String(i - this.#position));
        item.style.setProperty('--look-slot', String(slot));
        if (!jump) return;
        // Commit the new place before transitions come back on.
        item.getBoundingClientRect();
        item.removeAttribute('jumping');
      };
      // Every catwalk look dissolves in place; in the queue only those that change ends do.
      // Read the shown slot, since a fast step can cancel a look before it was placed.
      const before = Number(item.style.getPropertyValue('--look-slot'));
      const dissolves = style === 'catwalk' || (style === 'queue' && slot !== before - step);
      if (dissolves && !prefersReducedMotion()) this.#dissolve(item, place);
      else place();
    });
    this.#activate();
  }

  #dissolve(item, place) {
    const { opacity } = getComputedStyle(item);
    const gone = { opacity: 0, filter: 'blur(12px)' };
    const styles = getComputedStyle(document.documentElement);
    const ms = (name) => {
      const value = styles.getPropertyValue(name).trim();
      return parseFloat(value) * (value.endsWith('ms') ? 1 : 1000);
    };
    const leave = item.animate([{ opacity, filter: 'blur(0)' }, gone], {
      duration: ms('--duration-short'),
      easing: styles.getPropertyValue('--ease-in').trim(),
      fill: 'forwards',
    });
    this.#animations.push(leave);
    // A faster step cancels this before it finishes; that step then places the look itself.
    leave.onfinish = () => {
      place(true);
      leave.cancel();
      const enter = item.animate([gone, {}], {
        duration: ms('--duration-medium'),
        easing: styles.getPropertyValue('--ease-out').trim(),
      });
      this.#animations.push(enter);
    };
  }

  #activate() {
    const index = this.#index;
    this.items.forEach((item, i) => {
      item.toggleAttribute('active', i === index);
      if (i === index) item.removeAttribute('aria-hidden');
      else item.setAttribute('aria-hidden', 'true');
    });
    this.panels.forEach((panel, i) => {
      panel.toggleAttribute('active', i === index);
    });
    this.steps.forEach((step, i) => {
      if (i === index) step.setAttribute('aria-current', 'true');
      else step.removeAttribute('aria-current');
    });
    const status = this.querySelector('[look-status]');
    if (status && !this.#timer) status.textContent = this.steps[index]?.textContent.trim() || '';
  }

  /* ---------- Controls ---------- */
  #onClick = (event) => {
    const { target } = event;
    if (target.closest('[look-play]')) {
      if (this.#timer) this.#stop();
      else this.#start();
      return;
    }
    const add = target.closest('[piece-add]');
    if (add) {
      this.#addPiece(add);
      return;
    }
    const step = target.closest('[look-step]');
    const item = target.closest('[look-item]');
    if (target.closest('[look-prev]')) this.#userMove(() => this.#move(-1));
    else if (target.closest('[look-next]')) this.#userMove(() => this.#move(1));
    else if (step) this.#userMove(() => this.goTo(Number(step.getAttribute('look-step'))));
    else if (item) this.#userMove(() => this.goTo(this.items.indexOf(item)));
  };

  #userMove(move) {
    this.#stop();
    move();
  }

  #start() {
    this.#timer = setInterval(() => {
      if (!document.hidden) this.#move(1);
    }, PLAY_INTERVAL);
    this.#syncPlay();
    this.#move(1);
  }

  #stop() {
    clearInterval(this.#timer);
    this.#timer = null;
    this.#syncPlay();
  }

  #syncPlay() {
    if (!this.play) return;
    const playing = Boolean(this.#timer);
    this.play.setAttribute('aria-label', this.play.getAttribute(playing ? 'label-pause' : 'label-play'));
    this.play.querySelector('[icon-play]').hidden = playing;
    this.play.querySelector('[icon-pause]').hidden = !playing;
  }

  #swipe(signal) {
    let startX = null;
    this.stage.addEventListener('dragstart', (event) => event.preventDefault(), { signal });
    this.stage.addEventListener(
      'pointerdown',
      (event) => {
        startX = event.isPrimary && event.button === 0 ? event.clientX : null;
      },
      { signal },
    );
    this.stage.addEventListener(
      'pointerup',
      (event) => {
        if (startX === null) return;
        const distance = event.clientX - startX;
        startX = null;
        if (Math.abs(distance) < SWIPE_DISTANCE) return;
        const flow = getComputedStyle(this).direction === 'rtl' ? -1 : 1;
        this.#userMove(() => this.#move(distance * flow < 0 ? 1 : -1));
        // Swallow the click that follows a swipe, so it does not open a pin or pick a look.
        const squelch = (click) => {
          click.preventDefault();
          click.stopPropagation();
        };
        this.stage.addEventListener('click', squelch, { capture: true, once: true });
        setTimeout(() => this.stage.removeEventListener('click', squelch, { capture: true }), 0);
      },
      { signal },
    );
    this.stage.addEventListener(
      'pointercancel',
      () => {
        startX = null;
      },
      { signal },
    );
  }

  #onBlockSelect = (event) => {
    if (!this.contains(event.target)) return;
    const item = event.target.closest('[look-item]');
    const piece = event.target.closest('[look-piece]');
    if (item) this.#userMove(() => this.goTo(this.items.indexOf(item)));
    else if (piece) this.#userMove(() => this.goTo(Number(piece.getAttribute('look-index'))));
  };

  /* ---------- Cart ---------- */
  #onChange = (event) => {
    const select = event.target.closest('[piece-variant]');
    if (!select) return;
    const slot = select.closest('[look-piece]').querySelector('[piece-price]');
    slot.innerHTML = select.selectedOptions[0].getAttribute('price-html');
    this.#syncTotal(select.form);
  };

  #syncTotal(form) {
    const total = [...form.querySelectorAll('[piece-variant]')].reduce((sum, field) => {
      const source = field.selectedOptions?.[0] || field;
      return sum + Number(source.getAttribute('price'));
    }, 0);
    const format = JSON.parse(this.querySelector('[money-format]').textContent);
    // Money formats may hold markup, so read the result back as text.
    const doc = new DOMParser().parseFromString(formatMoney(total, format), 'text/html');
    form.querySelector('[look-total]').textContent = doc.body.textContent;
  }

  #onSubmit = (event) => {
    event.preventDefault();
    this.#add(new FormData(event.target), event.target.querySelector('[look-add]'));
  };

  #addPiece(button) {
    const formData = new FormData();
    formData.set('id', button.closest('[look-piece]').querySelector('[piece-variant]').value);
    formData.set('quantity', '1');
    this.#add(formData, button);
  }

  async #add(formData, button) {
    if (button.getAttribute('aria-busy') === 'true') return;
    this.#stop();
    const error = button.closest('[look-panel]').querySelector('[look-error]');
    error.hidden = true;
    button.setAttribute('aria-busy', 'true');
    try {
      await cart.addForm(formData, button);
    } catch (reason) {
      error.textContent = reason.message;
      error.hidden = false;
    } finally {
      button.removeAttribute('aria-busy');
    }
  }
}

if (!customElements.get('shop-the-look')) customElements.define('shop-the-look', ShopTheLook);
