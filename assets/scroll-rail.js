import { debounce, dragToScroll, prefersReducedMotion } from "theme/theme";
// frontend/entrypoints/scroll-rail.js
/** Horizontal scroll rail: swipe or drag moves it; prev/next buttons disable at the ends. */
var ScrollRail = class extends HTMLElement {
	connectedCallback() {
		this.track = this.querySelector("[rail-track]");
		this.prev = this.querySelector("[rail-prev]");
		this.next = this.querySelector("[rail-next]");
		if (!this.track) return;
		dragToScroll(this.track);
		this.prev?.addEventListener("click", () => this.prev.getAttribute("aria-disabled") !== "true" && this.#step(-1));
		this.next?.addEventListener("click", () => this.next.getAttribute("aria-disabled") !== "true" && this.#step(1));
		this.track.addEventListener("scroll", this.#update, { passive: true });
		document.addEventListener("shopify:block:select", this.#onBlockSelect);
		this.#update();
	}
	disconnectedCallback() {
		document.removeEventListener("shopify:block:select", this.#onBlockSelect);
	}
	#step(direction) {
		const item = this.track.querySelector("[rail-item]");
		const gap = parseFloat(getComputedStyle(this.track).columnGap) || 0;
		const distance = item ? item.offsetWidth + gap : this.track.clientWidth * .8;
		const rtl = getComputedStyle(this.track).direction === "rtl" ? -1 : 1;
		this.track.scrollBy({
			left: distance * direction * rtl,
			behavior: prefersReducedMotion() ? "auto" : "smooth"
		});
	}
	#update = debounce(() => {
		const max = this.track.scrollWidth - this.track.clientWidth - 2;
		const position = Math.abs(this.track.scrollLeft);
		this.prev?.setAttribute("aria-disabled", String(position <= 2));
		this.next?.setAttribute("aria-disabled", String(position >= max));
	}, 50);
	#onBlockSelect = (event) => {
		if (!this.contains(event.target)) return;
		event.target.scrollIntoView({
			behavior: "auto",
			block: "nearest",
			inline: "start"
		});
	};
};
if (!customElements.get("scroll-rail")) customElements.define("scroll-rail", ScrollRail);
