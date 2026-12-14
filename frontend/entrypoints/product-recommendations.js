/* Loads related or complementary products when the element nears the viewport. */
class ProductRecommendations extends HTMLElement {
  #observer = null;
  #abort = null;

  connectedCallback() {
    if (!('IntersectionObserver' in window)) {
      this.#load();
      return;
    }
    this.#observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        this.#observer.disconnect();
        this.#load();
      },
      { rootMargin: '0px 0px 400px 0px' },
    );
    // A hidden element (or its collapsed block wrapper) has no box; watch the nearest ancestor that does.
    let target = this;
    while (target.parentElement && target.getClientRects().length === 0) target = target.parentElement;
    this.#observer.observe(target);
  }

  disconnectedCallback() {
    this.#observer?.disconnect();
    this.#abort?.abort();
  }

  async #load() {
    const url = this.getAttribute('recs-url');
    if (!url) return;
    this.#abort = new AbortController();
    try {
      const response = await fetch(url, { signal: this.#abort.signal });
      if (!response.ok) throw new Error(String(response.status));
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      const fresh = doc.querySelector('[recs-content]');
      const target = this.querySelector('[recs-content]');
      if (!fresh || !target || fresh.children.length === 0 || !fresh.querySelector('a')) {
        this.hidden = true;
        return;
      }
      target.replaceWith(fresh);
      this.hidden = false;
    } catch (error) {
      if (error.name !== 'AbortError') this.hidden = true;
    }
  }
}

if (!customElements.get('product-recommendations')) {
  customElements.define('product-recommendations', ProductRecommendations);
}
