// frontend/entrypoints/shoppable-image.js
var CLOSE_DELAY_MS = 150;
var ShoppableImage = class extends HTMLElement {
	#ac = null;
	#closeTimer = null;
	#hoverHotspot = null;
	connectedCallback() {
		this.#ac = new AbortController();
		const { signal } = this.#ac;
		this.addEventListener("click", this.#onClick, { signal });
		this.addEventListener("keydown", this.#onKeydown, { signal });
		this.addEventListener("focusout", this.#onFocusOut, { signal });
		this.addEventListener("pointerover", this.#onPointerOver, { signal });
		this.addEventListener("pointerout", this.#onPointerOut, { signal });
		document.addEventListener("click", this.#onDocumentClick, { signal });
	}
	disconnectedCallback() {
		this.#ac?.abort();
		this.#cancelClose();
	}
	#onClick = (event) => {
		const toggle = event.target.closest("[hotspot-toggle]");
		if (!toggle) return;
		const open = toggle.getAttribute("aria-expanded") === "true";
		if (open && toggle.closest("[hotspot]") === this.#hoverHotspot) return;
		this.closeAll();
		if (!open) this.#open(toggle);
	};
	#open(toggle) {
		const card = this.querySelector(`#${CSS.escape(toggle.getAttribute("aria-controls"))}`);
		if (!card) return;
		toggle.setAttribute("aria-expanded", "true");
		card.hidden = false;
	}
	closeAll(returnFocus = false) {
		this.#cancelClose();
		this.#hoverHotspot = null;
		for (const toggle of this.querySelectorAll("[hotspot-toggle][aria-expanded=\"true\"]")) {
			toggle.setAttribute("aria-expanded", "false");
			const card = this.querySelector(`#${CSS.escape(toggle.getAttribute("aria-controls"))}`);
			if (card) card.hidden = true;
			if (returnFocus) toggle.focus();
		}
	}
	#onPointerOver = (event) => {
		if (!this.#isHoverPointer(event)) return;
		const hotspot = event.target.closest("[hotspot]");
		if (!hotspot || hotspot.contains(event.relatedTarget)) return;
		this.closeAll();
		this.#open(hotspot.querySelector("[hotspot-toggle]"));
		this.#hoverHotspot = hotspot;
	};
	#onPointerOut = (event) => {
		if (!this.#isHoverPointer(event)) return;
		const hotspot = event.target.closest("[hotspot]");
		if (!hotspot || hotspot !== this.#hoverHotspot || hotspot.contains(event.relatedTarget)) return;
		if (event.relatedTarget?.closest?.("dialog") || document.querySelector("dialog[open]")) return;
		this.#cancelClose();
		this.#closeTimer = setTimeout(() => this.closeAll(), CLOSE_DELAY_MS);
	};
	#isHoverPointer(event) {
		return event.pointerType === "mouse" && window.matchMedia("(hover: hover)").matches;
	}
	#cancelClose() {
		clearTimeout(this.#closeTimer);
		this.#closeTimer = null;
	}
	#onKeydown = (event) => {
		if (event.key === "Escape") this.closeAll(true);
	};
	#onFocusOut = (event) => {
		if (event.relatedTarget?.closest("dialog")) return;
		const hotspot = event.target.closest("[hotspot]");
		if (hotspot && !hotspot.contains(event.relatedTarget)) {
			if (hotspot.querySelector("[hotspot-toggle][aria-expanded=\"true\"]") && event.relatedTarget) this.closeAll();
		}
	};
	#onDocumentClick = (event) => {
		if (!this.contains(event.target) && !event.target.closest?.("dialog")) this.closeAll();
	};
};
if (!customElements.get("shoppable-image")) customElements.define("shoppable-image", ShoppableImage);
document.addEventListener("shopify:block:select", (event) => {
	const toggle = event.target.querySelector?.("[hotspot-toggle]");
	const stage = event.target.closest?.("shoppable-image");
	if (!toggle || !stage) return;
	stage.closeAll();
	toggle.click();
});
