// frontend/entrypoints/deferred-video.js
/** Poster first; the real player (video or embed) only loads on the first play click. */
var DeferredVideo = class extends HTMLElement {
	connectedCallback() {
		this.querySelector("[play-btn]")?.addEventListener("click", this.#load, { once: true });
	}
	#load = () => {
		const player = this.querySelector("[video-template]")?.content.firstElementChild?.cloneNode(true);
		if (!player) return;
		this.querySelector("[play-btn]")?.replaceWith(player);
		player.focus?.();
	};
};
if (!customElements.get("deferred-video")) customElements.define("deferred-video", DeferredVideo);
