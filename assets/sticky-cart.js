import { prefersReducedMotion } from "theme/theme";
// frontend/entrypoints/sticky-cart.js
var StickyCart = class extends HTMLElement {
	connectedCallback() {
		const id = this.getAttribute("watch");
		this.form = id ? document.getElementById(id) : null;
		if (!this.form) return;
		this.observer = new IntersectionObserver(([entry]) => this.#update(entry), { threshold: 0 });
		this.observer.observe(this.form);
		this.addEventListener("change", this.#onChange);
		this.addEventListener("click", this.#onClick);
	}
	disconnectedCallback() {
		this.observer?.disconnect();
		this.removeEventListener("change", this.#onChange);
		this.removeEventListener("click", this.#onClick);
	}
	#update(entry) {
		const scrolledPast = !entry.isIntersecting && entry.boundingClientRect.bottom < 0;
		this.style.setProperty("--sticky-offset", `${this.#bottomBarHeight()}px`);
		this.toggleAttribute("visible", scrolledPast);
		this.toggleAttribute("inert", !scrolledPast);
	}
	#bottomBarHeight() {
		for (const el of document.body.children) {
			if (el === this || el.tagName === "SCRIPT") continue;
			const style = getComputedStyle(el);
			if (style.position !== "fixed" || style.bottom !== "0px") continue;
			const height = el.offsetHeight;
			if (height > 0 && height < 140 && el.offsetWidth >= window.innerWidth * .9) return height;
		}
		return 0;
	}
	#onChange = (event) => {
		if (!event.target.hasAttribute("sticky-quantity")) return;
		const main = this.form.querySelector("input[name=\"quantity\"]");
		if (main) main.value = event.target.value;
	};
	#onClick = (event) => {
		if (!event.target.closest("[sticky-change]")) return;
		const picker = this.closest("product-info")?.querySelector("[option-group]");
		if (!picker) return;
		picker.scrollIntoView({
			block: "center",
			behavior: prefersReducedMotion() ? "auto" : "smooth"
		});
		picker.querySelector("[option-input]:checked, select[option-input]")?.focus({ preventScroll: true });
	};
};
if (!customElements.get("sticky-cart")) customElements.define("sticky-cart", StickyCart);
