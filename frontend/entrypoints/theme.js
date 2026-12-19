/* Folio — shared runtime. Section components import from this module. */

const config = window.Folio || { routes: {}, strings: {} };

/** Event names used across components. */
export const EVENTS = {
  cartUpdated: 'folio:cart-updated',
  cartError: 'folio:cart-error',
  variantChanged: 'folio:variant-changed',
};

export function emit(name, detail = {}) {
  document.dispatchEvent(new CustomEvent(name, { detail }));
}

export function on(name, handler) {
  document.addEventListener(name, handler);
  return () => document.removeEventListener(name, handler);
}

export function routeUrl(key) {
  return config.routes[key] || '/';
}

export function strings() {
  return config.strings;
}

export function debounce(fn, wait = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Minimal money formatter for prices worked out in the browser. */
export function formatMoney(cents, format) {
  const value = Number(cents) / 100;
  const pattern = /\{\{\s*(\w+)\s*\}\}/;
  const match = format.match(pattern);
  const key = match ? match[1] : 'amount';
  const withDelimiters = (decimals, thousands, decimal) => {
    const fixed = value.toFixed(decimals).split('.');
    const whole = fixed[0].replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
    return fixed[1] ? `${whole}${decimal}${fixed[1]}` : whole;
  };
  const formats = {
    amount: () => withDelimiters(2, ',', '.'),
    amount_no_decimals: () => withDelimiters(0, ',', '.'),
    amount_with_comma_separator: () => withDelimiters(2, '.', ','),
    amount_no_decimals_with_comma_separator: () => withDelimiters(0, '.', ','),
    amount_with_apostrophe_separator: () => withDelimiters(2, "'", '.'),
    amount_with_space_separator: () => withDelimiters(2, ' ', ','),
  };
  return format.replace(pattern, (formats[key] || formats.amount)());
}

/** Lets mouse users drag a scroll-snap track. Touch and trackpads already swipe natively. */
export function dragToScroll(track) {
  let startX = 0;
  let startLeft = 0;
  let dragging = false;

  const squelchClick = (event) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const onMove = (event) => {
    const delta = event.clientX - startX;
    if (!dragging && Math.abs(delta) > 4) {
      dragging = true;
      track.setPointerCapture(event.pointerId);
      // Snapping is off while the pointer is down so the track follows the hand.
      track.setAttribute('dragging', '');
    }
    if (dragging) track.scrollLeft = startLeft - delta;
  };

  const onUp = () => {
    track.removeEventListener('pointermove', onMove);
    track.removeEventListener('pointerup', onUp);
    track.removeEventListener('pointercancel', onUp);
    if (!dragging) return;
    dragging = false;
    track.removeAttribute('dragging');
    // The release lands on a card; swallow that one click so it does not follow the link.
    track.addEventListener('click', squelchClick, { capture: true, once: true });
    setTimeout(() => track.removeEventListener('click', squelchClick, { capture: true }), 0);
  };

  track.addEventListener('dragstart', (event) => event.preventDefault());
  track.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    startX = event.clientX;
    startLeft = track.scrollLeft;
    track.addEventListener('pointermove', onMove);
    track.addEventListener('pointerup', onUp);
    track.addEventListener('pointercancel', onUp);
  });
}

/** Fetches sections via the Section Rendering API and returns a map of id → Document. */
export async function fetchSections(url, sectionIds, signal) {
  const target = new URL(url, window.location.origin);
  target.searchParams.set('sections', sectionIds.join(','));
  const response = await fetch(target, { signal });
  if (!response.ok) throw new Error(`Section request failed: ${response.status}`);
  const json = await response.json();
  return parseSections(json);
}

export function parseSections(json) {
  const parser = new DOMParser();
  const docs = {};
  for (const [id, html] of Object.entries(json || {})) {
    if (html) docs[id] = parser.parseFromString(html, 'text/html');
  }
  return docs;
}

/** Replaces the element matching `selector` in the live DOM with the one from `doc`. */
export function swapFrom(doc, selector) {
  const next = doc.querySelector(selector);
  const current = document.querySelector(selector);
  if (next && current) current.replaceWith(next);
  return next;
}

/** Section ids that re-render after any cart change; components register theirs. */
const cartSections = new Set();

export function registerCartSection(id) {
  if (id) cartSections.add(id);
}

async function cartRequest(path, body) {
  const sections = [...cartSections];
  const payload = sections.length ? { ...body, sections, sections_url: window.location.pathname } : body;
  const response = await fetch(`${routeUrl(path)}.js`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await response.json();
  if (!response.ok || json.status) {
    const message = json.description || json.message || strings().cartError;
    emit(EVENTS.cartError, { message });
    throw new Error(message);
  }
  return json;
}

export const cart = {
  /** Adds a FormData (from a product form) to the cart. */
  async addForm(formData, source) {
    const sections = [...cartSections];
    if (sections.length) {
      formData.set('sections', sections.join(','));
      formData.set('sections_url', window.location.pathname);
    }
    let json = {};
    let ok = false;
    try {
      const response = await fetch(`${routeUrl('cart_add_url')}.js`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: formData,
      });
      json = await response.json();
      ok = response.ok && !json.status;
    } catch {
      // Offline or a non-JSON reply: shoppers get the translated general message below.
    }
    if (!ok) {
      const message = json.description || json.message || strings().cartError;
      emit(EVENTS.cartError, { message, source });
      throw new Error(message);
    }
    emit(EVENTS.cartUpdated, { action: 'add', item: json, sections: parseSections(json.sections), source });
    // Without a drawer, the cart page is the confirmation, wherever the add came from.
    if (window.Folio?.cartType === 'page') window.location.href = routeUrl('cart_url');
    return json;
  },

  async change(line, quantity, source) {
    const json = await cartRequest('cart_change_url', { line, quantity });
    emit(EVENTS.cartUpdated, { action: 'change', cart: json, sections: parseSections(json.sections), source });
    return json;
  },

  async update(updates, source) {
    const json = await cartRequest('cart_update_url', updates);
    emit(EVENTS.cartUpdated, { action: 'update', cart: json, sections: parseSections(json.sections), source });
    return json;
  },
};

/* ---------- Mini product add ----------
   Shared by every mini product card (hotspots, sale banner), so a page with several never adds twice.
   aria-disabled rather than disabled while busy, so keyboard focus stays on the button. */
document.addEventListener('click', async (event) => {
  const button = event.target.closest?.('[mini-add]');
  if (!button) return;
  event.preventDefault();
  if (button.getAttribute('aria-disabled') === 'true') return;
  const error = document.getElementById(button.getAttribute('aria-describedby'));
  const formData = new FormData();
  formData.set('id', button.getAttribute('variant-id'));
  formData.set('quantity', '1');
  if (error) {
    error.textContent = '';
    error.hidden = true;
  }
  button.setAttribute('aria-busy', 'true');
  button.setAttribute('aria-disabled', 'true');
  try {
    await cart.addForm(formData, button);
    button.setAttribute('added', '');
    setTimeout(() => button.removeAttribute('added'), 1500);
  } catch (reason) {
    if (error) {
      error.hidden = false;
      // Text lands a frame after the region is shown, or some screen readers miss the alert.
      requestAnimationFrame(() => {
        error.textContent = reason.message;
      });
    }
  } finally {
    button.removeAttribute('aria-busy');
    button.removeAttribute('aria-disabled');
  }
});

/* ---------- Dialog openers ----------
   <button open-dialog="cart-drawer">…</button> opens <dialog id="cart-drawer">.
   <button close-dialog> closes the enclosing dialog. Native <dialog> handles
   focus trapping, Escape and focus return. */
export function openDialog(id, opener) {
  const dialog = document.getElementById(id);
  if (!dialog || dialog.open) return dialog;
  dialog.showModal();
  if (opener) {
    opener.setAttribute('aria-expanded', 'true');
    dialog.addEventListener('close', () => opener.setAttribute('aria-expanded', 'false'), { once: true });
  }
  return dialog;
}

/** Plays the dialog's exit animation (the [closing] styles) before closing it. */
export function closeDialog(dialog) {
  if (!dialog?.open || dialog.hasAttribute('closing')) return;
  if (prefersReducedMotion()) {
    dialog.close();
    return;
  }
  dialog.setAttribute('closing', '');
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    dialog.removeAttribute('closing');
    dialog.close();
  };
  dialog.addEventListener('animationend', finish, { once: true });
  setTimeout(finish, 400);
}

document.addEventListener('click', (event) => {
  const opener = event.target.closest('[open-dialog]');
  if (opener) {
    const dialog = openDialog(opener.getAttribute('open-dialog'), opener);
    if (dialog) event.preventDefault();
    return;
  }

  const closer = event.target.closest('[close-dialog]');
  if (closer) {
    closeDialog(closer.closest('dialog'));
    return;
  }

  // Click on the backdrop (the dialog element itself) closes it.
  if (event.target instanceof HTMLDialogElement && event.target.hasAttribute('light-dismiss')) {
    closeDialog(event.target);
  }
});

// Escape goes through the same exit animation as the close button.
document.addEventListener(
  'cancel',
  (event) => {
    if (!(event.target instanceof HTMLDialogElement) || event.target.hasAttribute('no-dismiss')) return;
    if (prefersReducedMotion()) return;
    event.preventDefault();
    closeDialog(event.target);
  },
  true,
);

/* ---------- Animated <details> ----------
   <details details-animate> opens and closes with a height tween instead of a jump. */
document.addEventListener('click', (event) => {
  const summary = event.target.closest('summary');
  const details = summary?.parentElement;
  if (!details?.hasAttribute('details-animate') || prefersReducedMotion()) return;
  event.preventDefault();
  if (details.getAnimations().length) return;
  const closedHeight = `${summary.offsetHeight}px`;
  details.style.overflow = 'hidden';
  if (details.open) {
    const openHeight = `${details.offsetHeight}px`;
    details
      .animate({ height: [openHeight, closedHeight] }, { duration: 220, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' })
      .finished.then(() => {
        details.open = false;
        details.style.overflow = '';
      });
  } else {
    details.style.height = closedHeight;
    details.open = true;
    const openHeight = `${details.scrollHeight}px`;
    details.style.height = '';
    details
      .animate({ height: [closedHeight, openHeight] }, { duration: 260, easing: 'cubic-bezier(0.2, 0, 0, 1)' })
      .finished.then(() => {
        details.style.overflow = '';
      });
  }
});

/* ---------- Quantity input ---------- */
class QuantityInput extends HTMLElement {
  connectedCallback() {
    this.input = this.querySelector('input');
    this.addEventListener('click', this.#onClick);
  }

  disconnectedCallback() {
    this.removeEventListener('click', this.#onClick);
  }

  #onClick = (event) => {
    const button = event.target.closest('[qty-step]');
    if (!button || !this.input) return;
    event.preventDefault();
    const step = Number(this.input.step) || 1;
    const min = Number(this.input.min) || 0;
    const max = this.input.max ? Number(this.input.max) : Number.POSITIVE_INFINITY;
    const delta = button.getAttribute('qty-step') === 'down' ? -step : step;
    const next = Math.min(max, Math.max(min, (Number(this.input.value) || 0) + delta));
    if (next === Number(this.input.value)) return;
    this.input.value = String(next);
    this.input.dispatchEvent(new Event('change', { bubbles: true }));
  };
}

if (!customElements.get('quantity-input')) customElements.define('quantity-input', QuantityInput);

/* ---------- Live announcer ---------- */
export function announce(message) {
  const region = document.getElementById('live-region');
  if (!region) return;
  region.textContent = '';
  requestAnimationFrame(() => {
    region.textContent = message;
  });
}

/* ---------- Header height, used by sticky elements ---------- */
function measureHeader() {
  const header = document.querySelector('[site-header]');
  if (header) document.documentElement.style.setProperty('--header-height', `${header.offsetHeight}px`);
}

measureHeader();
window.addEventListener('resize', debounce(measureHeader, 150));
document.addEventListener('shopify:section:load', measureHeader);
