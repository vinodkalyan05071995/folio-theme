import { debounce } from '@theme';

/**
 * Stacked timeline: CSS pins each card. This only unpins cards whose content doesn't fit the
 * pinned height, so nothing is trapped, and brings a covered card back when focus lands in it.
 */
class TimelineStack extends HTMLElement {
  #events = null;

  connectedCallback() {
    this.cards = [...this.querySelectorAll('[stack-card]')];
    if (this.cards.length === 0) return;
    this.#events = new AbortController();
    const { signal } = this.#events;
    window.addEventListener('resize', this.#refit, { passive: true, signal });
    this.addEventListener('focusin', this.#onFocus, { signal });
    this.#fit();
    document.fonts?.ready.then(() => this.#fit());
  }

  disconnectedCallback() {
    this.#events?.abort();
    this.#events = null;
  }

  #refit = debounce(() => this.#fit(), 120);

  #fit() {
    for (const card of this.cards) card.removeAttribute('unpinned');
    // Measure every card in its pinned size first, then write, so layout is read once.
    const overflowing = this.cards.map(
      (card) => getComputedStyle(card).position === 'sticky' && card.scrollHeight > card.clientHeight + 1,
    );
    this.cards.forEach((card, i) => {
      card.toggleAttribute('unpinned', overflowing[i]);
    });
  }

  #onFocus = (event) => {
    const card = event.target.closest('[stack-card]');
    if (!card) return;
    const box = event.target.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    if (hit && card.contains(hit)) return;
    // A later card covers this one: scroll back to its place in the flow.
    card.previousElementSibling?.scrollIntoView({ block: 'start', behavior: 'auto' });
  };
}

if (!customElements.get('timeline-stack')) customElements.define('timeline-stack', TimelineStack);
