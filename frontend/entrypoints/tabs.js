/* Tabs following the WAI-ARIA tabs pattern: arrows, Home and End move between tabs.
   A vertical tablist uses up and down instead of left and right. */

class TabGroup extends HTMLElement {
  connectedCallback() {
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeydown);
    document.addEventListener('shopify:block:select', this.#onBlockSelect);
  }

  disconnectedCallback() {
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('keydown', this.#onKeydown);
    document.removeEventListener('shopify:block:select', this.#onBlockSelect);
  }

  get tabs() {
    return [...this.querySelectorAll('[tab]')];
  }

  select(tab, focus = false) {
    for (const item of this.tabs) {
      const selected = item === tab;
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(item.getAttribute('aria-controls'));
      if (panel) panel.hidden = !selected;
    }
    tab.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    if (focus) tab.focus();
  }

  #onClick = (event) => {
    const tab = event.target.closest('[tab]');
    if (tab && this.contains(tab)) this.select(tab);
  };

  #onKeydown = (event) => {
    const tab = event.target.closest('[tab]');
    if (!tab) return;
    const tabs = this.tabs;
    const index = tabs.indexOf(tab);
    const rtl = getComputedStyle(this).direction === 'rtl';
    let next = null;
    const vertical = tab.closest('[role="tablist"]')?.getAttribute('aria-orientation') === 'vertical';
    const step = rtl && !vertical ? -1 : 1;
    if (event.key === (vertical ? 'ArrowDown' : 'ArrowRight')) next = tabs[(index + step + tabs.length) % tabs.length];
    if (event.key === (vertical ? 'ArrowUp' : 'ArrowLeft')) next = tabs[(index - step + tabs.length) % tabs.length];
    if (event.key === 'Home') next = tabs[0];
    if (event.key === 'End') next = tabs[tabs.length - 1];
    if (!next) return;
    event.preventDefault();
    this.select(next, true);
  };

  #onBlockSelect = (event) => {
    const tab = this.querySelector(`[tab][id="Tab-${event.detail.blockId}"]`);
    if (tab) this.select(tab);
  };
}

if (!customElements.get('tab-group')) customElements.define('tab-group', TabGroup);
