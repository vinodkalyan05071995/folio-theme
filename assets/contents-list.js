/** Contents page: the hovered or focused collection line shows its image in the side pane. */
class ContentsList extends HTMLElement {
  connectedCallback() {
    this.addEventListener('pointerover', this.#onActivate);
    this.addEventListener('focusin', this.#onActivate);
  }

  disconnectedCallback() {
    this.removeEventListener('pointerover', this.#onActivate);
    this.removeEventListener('focusin', this.#onActivate);
  }

  #onActivate = (event) => {
    const item = event.target.closest('[contents-item]');
    if (!item) return;
    const index = item.getAttribute('contents-item');
    for (const preview of this.querySelectorAll('[contents-preview]')) {
      preview.toggleAttribute('active', preview.getAttribute('contents-preview') === index);
    }
    for (const line of this.querySelectorAll('[contents-item]')) {
      line.toggleAttribute('active', line === item);
    }
  };
}

if (!customElements.get('contents-list')) customElements.define('contents-list', ContentsList);
