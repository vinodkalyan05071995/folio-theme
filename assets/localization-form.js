// frontend/entrypoints/localization-form.js
var LocalizationForm = class extends HTMLElement {
	connectedCallback() {
		this.form = this.querySelector("form");
		this.addEventListener("change", this.#onChange);
	}
	disconnectedCallback() {
		this.removeEventListener("change", this.#onChange);
	}
	#onChange = (event) => {
		if (!(event.target instanceof HTMLSelectElement)) return;
		this.form?.requestSubmit();
	};
};
if (!customElements.get("localization-form")) customElements.define("localization-form", LocalizationForm);
