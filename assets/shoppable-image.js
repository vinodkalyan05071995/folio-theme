/* Hotspots: one card open at a time; Escape, outside click and focus-out close it. */
class ShoppableImage extends HTMLElement {
  connectedCallback() {
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeydown);
    this.addEventListener('focusout', this.#onFocusOut);
    document.addEventListener('click', this.#onDocumentClick);
  }

  disconnectedCallback() {
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('keydown', this.#onKeydown);
    this.removeEventListener('focusout', this.#onFocusOut);
    document.removeEventListener('click', this.#onDocumentClick);
  }

  #onClick = (event) => {
    const toggle = event.target.closest('[hotspot-toggle]');
    if (!toggle) return;
    const open = toggle.getAttribute('aria-expanded') === 'true';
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
    for (const toggle of this.querySelectorAll('[hotspot-toggle][aria-expanded="true"]')) {
      toggle.setAttribute('aria-expanded', 'false');
      const card = this.querySelector(`#${CSS.escape(toggle.getAttribute('aria-controls'))}`);
      if (card) card.hidden = true;
      if (returnFocus) toggle.focus();
    }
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
