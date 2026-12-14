/* WAI-ARIA tabs with automatic activation; panels live beside the tablist. */
class CollectionTabs extends HTMLElement {
  connectedCallback() {
    this.section = this.closest('.shopify-section') || document;
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeydown);
  }

  disconnectedCallback() {
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('keydown', this.#onKeydown);
  }

  get tabs() {
    return [...this.querySelectorAll('[tab]')];
  }

  select(tab, focus = false) {
    for (const item of this.tabs) {
      const active = item === tab;
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
      const panel = this.section.querySelector(`#${CSS.escape(item.getAttribute('aria-controls'))}`);
      if (panel) panel.hidden = !active;
    }
    if (focus) tab.focus();
  }

  #onClick = (event) => {
    const tab = event.target.closest('[tab]');
    if (tab) this.select(tab);
  };

  #onKeydown = (event) => {
    const tabs = this.tabs;
    const index = tabs.indexOf(document.activeElement);
    if (index === -1) return;
    const rtl = getComputedStyle(this).direction === 'rtl';
    const keys = {
      ArrowRight: rtl ? -1 : 1,
      ArrowLeft: rtl ? 1 : -1,
      Home: -index,
      End: tabs.length - 1 - index,
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    const next = (index + keys[event.key] + tabs.length) % tabs.length;
    this.select(tabs[next], true);
  };
}

if (!customElements.get('collection-tabs')) customElements.define('collection-tabs', CollectionTabs);

document.addEventListener('shopify:block:select', (event) => {
  const tab = event.target.closest?.('[tab]');
  tab?.closest('collection-tabs')?.select(tab);
});
