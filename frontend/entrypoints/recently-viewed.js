/* Stores viewed product handles in localStorage and renders them as cards. */
import { routeUrl } from '@theme';

const KEY = 'folio:recently-viewed';
const MAX = 12;

function read() {
  try {
    const list = JSON.parse(window.localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter((h) => typeof h === 'string') : [];
  } catch {
    return [];
  }
}

function write(list) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    // Storage blocked or full: the section simply stays hidden.
  }
}

/* <recently-viewed-record handle="..."> on the product page records a view. */
class RecentlyViewedRecord extends HTMLElement {
  connectedCallback() {
    const handle = this.getAttribute('handle');
    if (!handle) return;
    write([handle, ...read().filter((h) => h !== handle)]);
  }
}

class RecentlyViewed extends HTMLElement {
  #abort = null;

  connectedCallback() {
    if (window.Shopify?.designMode) return;
    this.#render();
  }

  disconnectedCallback() {
    this.#abort?.abort();
  }

  async #render() {
    const limit = Number(this.getAttribute('limit')) || 4;
    const exclude = this.getAttribute('exclude');
    const handles = read()
      .filter((h) => h !== exclude)
      .slice(0, limit);
    if (!handles.length) return;

    this.#abort = new AbortController();
    const root = routeUrl('root_url').replace(/\/$/, '');
    const parser = new DOMParser();
    const results = await Promise.all(
      handles.map(async (handle) => {
        try {
          const url = `${root}/products/${encodeURIComponent(handle)}?section_id=product-card-render`;
          const response = await fetch(url, { signal: this.#abort.signal });
          if (!response.ok) return null;
          const doc = parser.parseFromString(await response.text(), 'text/html');
          return doc.querySelector('[product-card-render] [product-card]');
        } catch {
          return null;
        }
      }),
    );

    const cards = results.filter(Boolean);
    // Drop handles that no longer resolve (deleted or unpublished products).
    if (cards.length !== handles.length) {
      const valid = new Set(handles.filter((_, i) => results[i]));
      write(read().filter((h) => !handles.includes(h) || valid.has(h)));
    }
    if (!cards.length) return;

    const list = this.querySelector('[recent-list]');
    list.replaceChildren(
      ...cards.map((card) => {
        const item = document.createElement('li');
        item.append(document.adoptNode(card));
        return item;
      }),
    );
    this.hidden = false;
  }
}

if (!customElements.get('recently-viewed-record'))
  customElements.define('recently-viewed-record', RecentlyViewedRecord);
if (!customElements.get('recently-viewed')) customElements.define('recently-viewed', RecentlyViewed);
