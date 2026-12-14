import { debounce, routeUrl } from '@theme';

/* Combobox over predictive search results. Arrow keys move aria-activedescendant
   through [role=option]; Enter follows the active option's link. */
class PredictiveSearch extends HTMLElement {
  #controller = null;
  #cache = new Map();

  connectedCallback() {
    if (!this.hasAttribute('enabled')) return;
    this.input = this.querySelector('[search-input]');
    this.results = this.querySelector('[search-results]');
    this.status = this.querySelector('[search-status]');
    this.form = this.querySelector('[search-form]');
    if (!this.input || !this.results) return;

    this.input.addEventListener('input', this.#onInput);
    this.input.addEventListener('keydown', this.#onKeydown);
    this.results.addEventListener('mousemove', this.#onPointer);
    this.closest('dialog')?.addEventListener('close', this.#reset);
  }

  disconnectedCallback() {
    this.#controller?.abort();
    this.input?.removeEventListener('input', this.#onInput);
    this.input?.removeEventListener('keydown', this.#onKeydown);
    this.results?.removeEventListener('mousemove', this.#onPointer);
    this.closest('dialog')?.removeEventListener('close', this.#reset);
  }

  #onInput = debounce(() => {
    const terms = this.input.value.trim();
    if (!terms) {
      this.#close();
      return;
    }
    this.#search(terms);
  }, 220);

  async #search(terms) {
    const url = new URL(routeUrl('predictive_search_url'), window.location.origin);
    url.searchParams.set('q', terms);
    url.searchParams.set('section_id', this.getAttribute('section-id'));
    url.searchParams.set('resources[type]', 'query,product,collection,page,article');
    url.searchParams.set('resources[limit]', '6');
    url.searchParams.set('resources[limit_scope]', 'each');
    url.searchParams.set('resources[options][prefix]', 'last');

    const key = url.toString();
    if (this.#cache.has(key)) {
      this.#render(this.#cache.get(key));
      return;
    }

    this.#controller?.abort();
    this.#controller = new AbortController();
    this.setAttribute('loading', '');
    try {
      const response = await fetch(url, { signal: this.#controller.signal });
      if (!response.ok) throw new Error(String(response.status));
      const text = await response.text();
      const html =
        new DOMParser().parseFromString(text, 'text/html').querySelector('[predictive-results]')?.outerHTML || '';
      this.#cache.set(key, html);
      this.#render(html);
    } catch (error) {
      if (error.name !== 'AbortError') this.#close();
    } finally {
      this.removeAttribute('loading');
    }
  }

  #render(html) {
    this.results.innerHTML = html;
    this.input.setAttribute('aria-expanded', 'true');
    this.input.removeAttribute('aria-activedescendant');
    const count = Number(this.results.querySelector('[predictive-results]')?.getAttribute('result-count') || 0);
    if (this.status) {
      const template = this.status.closest('dialog')?.querySelector('[search-count-template]')?.textContent;
      this.status.textContent = '';
      requestAnimationFrame(() => {
        this.status.textContent = template ? template.replace('[count]', String(count)) : String(count);
      });
    }
  }

  #close() {
    this.#controller?.abort();
    this.results.innerHTML = '';
    this.input.setAttribute('aria-expanded', 'false');
    this.input.removeAttribute('aria-activedescendant');
  }

  #reset = () => {
    this.#close();
  };

  #options() {
    return [...this.results.querySelectorAll('[role="option"]')];
  }

  #setActive(option) {
    for (const item of this.#options()) item.setAttribute('aria-selected', String(item === option));
    if (option) {
      this.input.setAttribute('aria-activedescendant', option.id);
      option.scrollIntoView({ block: 'nearest' });
    } else {
      this.input.removeAttribute('aria-activedescendant');
    }
  }

  #onKeydown = (event) => {
    const options = this.#options();
    const current = options.findIndex((option) => option.getAttribute('aria-selected') === 'true');

    switch (event.key) {
      case 'ArrowDown': {
        if (!options.length) return;
        event.preventDefault();
        this.#setActive(options[(current + 1) % options.length]);
        break;
      }
      case 'ArrowUp': {
        if (!options.length) return;
        event.preventDefault();
        this.#setActive(options[current <= 0 ? options.length - 1 : current - 1]);
        break;
      }
      case 'Enter': {
        if (current < 0) return;
        const link = options[current].querySelector('a');
        if (!link) return;
        event.preventDefault();
        window.location.href = link.href;
        break;
      }
      case 'Escape': {
        if (this.input.getAttribute('aria-expanded') !== 'true') return;
        // First Escape closes the listbox; the dialog stays open.
        event.preventDefault();
        event.stopPropagation();
        this.#close();
        break;
      }
    }
  };

  #onPointer = (event) => {
    const option = event.target.closest('[role="option"]');
    if (option && option.getAttribute('aria-selected') !== 'true') this.#setActive(option);
  };
}

if (!customElements.get('predictive-search')) customElements.define('predictive-search', PredictiveSearch);
