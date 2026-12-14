// frontend/entrypoints/before-after.js
/** Before/after comparison driven by a native range input, so keyboard and screen readers work. */
var ImageCompare = class extends HTMLElement {
	connectedCallback() {
		this.range = this.querySelector("[compare-range]");
		this.range?.addEventListener("input", this.#update);
		this.#update();
	}
	disconnectedCallback() {
		this.range?.removeEventListener("input", this.#update);
	}
	#update = () => {
		if (!this.range) return;
		this.style.setProperty("--position", `${this.range.value}%`);
		this.range.setAttribute("aria-valuetext", `${this.range.value}%`);
	};
};
if (!customElements.get("image-compare")) customElements.define("image-compare", ImageCompare);
