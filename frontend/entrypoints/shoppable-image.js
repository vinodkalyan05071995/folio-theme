import { cart } from '@theme';

// Lets the pointer cross the gap between a hotspot dot and its card before it closes.
const CLOSE_DELAY_MS = 150;
const ADDED_MS = 1500;

/* Hotspots open on hover (mouse) or tap; one card open at a time. Escape, outside click and focus-out close it. */
class ShoppableImage extends HTMLElement {
  #ac = null;
  #closeTimer = null;
  #hoverHotspot = null;

  connectedCallback() {
    this.#ac = new AbortController();
    const { signal } = this.#ac;
    this.addEventListener('click', this.#onClick, { signal });
    this.addEventListener('keydown', this.#onKeydown, { signal });
    this.addEventListener('focusout', this.#onFocusOut, { signal });
    this.addEventListener('pointerover', this.#onPointerOver, { signal });
    this.addEventListener('pointerout', this.#onPointerOut, { signal });
    document.addEventListener('click', this.#onDocumentClick, { signal });
  }

  disconnectedCallback() {
    this.#ac?.abort();
    this.#cancelClose();
  }

  #onClick = (event) => {
    const add = event.target.closest('[hotspot-add]');
    if (add) {
      this.#add(add);
      return;
    }
    const toggle = event.target.closest('[hotspot-toggle]');
    if (!toggle) return;
    const open = toggle.getAttribute('aria-expanded') === 'true';
    // A click on a card the pointer just opened keeps it open.
    if (open && toggle.closest('[hotspot]') === this.#hoverHotspot) return;
    this.closeAll();
    if (!open) this.#open(toggle);
  };

  #open(toggle) {
    const card = this.querySelector(`#${CSS.escape(toggle.getAttribute('aria-controls'))}`);
    if (!card) return;
    toggle.setAttribute('aria-expanded', 'true');
    card.hidden = false;
  }

  closeAll(returnFocus = false) {
    this.#cancelClose();
    this.#hoverHotspot = null;
    for (const toggle of this.querySelectorAll('[hotspot-toggle][aria-expanded="true"]')) {
      toggle.setAttribute('aria-expanded', 'false');
      const card = this.querySelector(`#${CSS.escape(toggle.getAttribute('aria-controls'))}`);
      if (card) card.hidden = true;
      if (returnFocus) toggle.focus();
    }
  }

  #onPointerOver = (event) => {
    if (!this.#isHoverPointer(event)) return;
    const hotspot = event.target.closest('[hotspot]');
    if (!hotspot || hotspot.contains(event.relatedTarget)) return;
    this.closeAll();
    this.#open(hotspot.querySelector('[hotspot-toggle]'));
    this.#hoverHotspot = hotspot;
  };

  #onPointerOut = (event) => {
    if (!this.#isHoverPointer(event)) return;
    const hotspot = event.target.closest('[hotspot]');
    if (!hotspot || hotspot !== this.#hoverHotspot || hotspot.contains(event.relatedTarget)) return;
    this.#cancelClose();
    this.#closeTimer = setTimeout(() => this.closeAll(), CLOSE_DELAY_MS);
  };

  #isHoverPointer(event) {
    return event.pointerType === 'mouse' && window.matchMedia('(hover: hover)').matches;
  }

  #cancelClose() {
    clearTimeout(this.#closeTimer);
    this.#closeTimer = null;
  }

  #onKeydown = (event) => {
    if (event.key === 'Escape') this.closeAll(true);
  };

  #onFocusOut = (event) => {
    const hotspot = event.target.closest('[hotspot]');
    if (hotspot && !hotspot.contains(event.relatedTarget)) {
      const toggle = hotspot.querySelector('[hotspot-toggle][aria-expanded="true"]');
      if (toggle && event.relatedTarget) this.closeAll();
    }
  };

  #onDocumentClick = (event) => {
    if (!this.contains(event.target)) this.closeAll();
  };

  // Goes through cart.addForm so the cart drawer, cart sections and events update like any other add.
  async #add(button) {
    if (button.getAttribute('aria-busy') === 'true') return;
    const error = button.closest('[hotspot-buy]').querySelector('[hotspot-error]');
    const label = button.textContent;
    const formData = new FormData();
    formData.set('id', button.getAttribute('variant-id'));
    formData.set('quantity', '1');
    error.textContent = '';
    button.setAttribute('aria-busy', 'true');
    try {
      await cart.addForm(formData, button);
      button.textContent = button.getAttribute('added-label');
      setTimeout(() => {
        button.textContent = label;
      }, ADDED_MS);
    } catch (reason) {
      error.textContent = reason.message;
    } finally {
      button.removeAttribute('aria-busy');
    }
  }
}

if (!customElements.get('shoppable-image')) customElements.define('shoppable-image', ShoppableImage);

// Editor: open the hotspot whose block is selected.
document.addEventListener('shopify:block:select', (event) => {
  const toggle = event.target.querySelector?.('[hotspot-toggle]');
  const stage = event.target.closest?.('shoppable-image');
  if (!toggle || !stage) return;
  stage.closeAll();
  toggle.click();
});
