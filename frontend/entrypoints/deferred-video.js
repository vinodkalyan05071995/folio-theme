/** Poster first; the real player (video or embed) only loads on the first play click. */
class DeferredVideo extends HTMLElement {
  connectedCallback() {
    this.querySelector('[play-btn]')?.addEventListener('click', this.#load, { once: true });
  }

  #load = () => {
    const template = this.querySelector('[video-template]');
    const player = template?.content.firstElementChild?.cloneNode(true);
    if (!player) return;
    this.querySelector('[play-btn]')?.replaceWith(player);
    player.focus?.();
  };
}

if (!customElements.get('deferred-video')) customElements.define('deferred-video', DeferredVideo);
