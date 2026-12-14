import { announce, debounce } from "theme/theme";
// frontend/entrypoints/facets.js
/**
* Enhances collection and search results: filter, sort and pagination
* re-render through the Section Rendering API without a full page load.
* Without JavaScript the same forms and links work as plain GET requests.
*/
var FacetsSection = class extends HTMLElement {
	#controller = null;
	connectedCallback() {
		this.sectionId = this.getAttribute("section-id");
		this.addEventListener("change", this.#onChange);
		this.addEventListener("input", this.#onInput);
		this.addEventListener("submit", this.#onSubmit);
		this.addEventListener("click", this.#onClick);
		window.addEventListener("popstate", this.#onPopState);
	}
	disconnectedCallback() {
		this.removeEventListener("change", this.#onChange);
		this.removeEventListener("input", this.#onInput);
		this.removeEventListener("submit", this.#onSubmit);
		this.removeEventListener("click", this.#onClick);
		window.removeEventListener("popstate", this.#onPopState);
		this.#controller?.abort();
	}
	#isFacetForm(form) {
		return form && (form.hasAttribute("facets-form") || form.hasAttribute("facets-sort-form"));
	}
	#onChange = (event) => {
		const target = event.target;
		if (target.hasAttribute("price-input")) return;
		if (this.#isFacetForm(target.form)) this.#submitForm(target.form);
	};
	#onInput = debounce((event) => {
		const target = event.target;
		if (target.hasAttribute("price-input") && this.#isFacetForm(target.form)) this.#submitForm(target.form);
	}, 700);
	#onSubmit = (event) => {
		if (!this.#isFacetForm(event.target)) return;
		event.preventDefault();
		this.#submitForm(event.target);
	};
	#onClick = (event) => {
		const link = event.target.closest("a[facets-link]");
		if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
		event.preventDefault();
		this.render(link.href, { scroll: link.hasAttribute("facets-page") });
	};
	#onPopState = () => {
		this.render(window.location.href, { push: false });
	};
	#submitForm(form) {
		const params = new URLSearchParams();
		for (const [key, value] of new FormData(form)) if (value !== "") params.append(key, value);
		const currentSort = new URLSearchParams(window.location.search).get("sort_by");
		if (!params.has("sort_by") && currentSort) params.set("sort_by", currentSort);
		const action = new URL(form.getAttribute("action"), window.location.origin);
		this.render(`${action.pathname}?${params.toString()}`);
	}
	async render(url, { push = true, scroll = false } = {}) {
		this.#controller?.abort();
		this.#controller = new AbortController();
		const target = new URL(url, window.location.origin);
		const fetchUrl = new URL(target);
		fetchUrl.searchParams.set("section_id", this.sectionId);
		this.setAttribute("aria-busy", "true");
		try {
			const response = await fetch(fetchUrl, { signal: this.#controller.signal });
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const next = new DOMParser().parseFromString(await response.text(), "text/html").querySelector("facets-section");
			if (!next) throw new Error("Missing facets section");
			this.#swap(next);
			if (push) history.pushState({ facets: true }, "", `${target.pathname}${target.search}`);
			const count = this.querySelector("[facets-count]");
			if (count) announce(count.textContent.trim());
			if (scroll) {
				this.scrollIntoView({ block: "start" });
				count?.focus({ preventScroll: true });
			}
		} catch (error) {
			if (error.name === "AbortError") return;
			window.location.href = target.toString();
		} finally {
			this.removeAttribute("aria-busy");
		}
	}
	#swap(next) {
		const openState = /* @__PURE__ */ new Map();
		for (const group of this.querySelectorAll("[facet-group]")) openState.set(group.id, group.open);
		const activeId = document.activeElement?.id;
		const hadFocus = this.contains(document.activeElement);
		this.#replace(next, "[facets-count]");
		this.#replace(next, "form[facets-sort-form]");
		this.#replace(next, "[facets-results]");
		for (const form of next.querySelectorAll("form[facets-form]")) (form.id ? this.querySelector(`#${CSS.escape(form.id)}`) : null)?.replaceWith(form);
		const footer = next.querySelector("[facets-drawer-footer]");
		if (footer) this.querySelector("[facets-drawer-footer]")?.replaceWith(footer);
		for (const group of this.querySelectorAll("[facet-group]")) if (openState.has(group.id)) group.open = openState.get(group.id);
		const focusTarget = activeId ? document.getElementById(activeId) : null;
		if (focusTarget && this.contains(focusTarget)) focusTarget.focus({ preventScroll: true });
		else if (hadFocus && !this.contains(document.activeElement)) this.querySelector("[facets-count]")?.focus({ preventScroll: true });
	}
	#replace(next, selector) {
		const incoming = next.querySelector(selector);
		const current = this.querySelector(selector);
		if (incoming && current) current.replaceWith(incoming);
	}
};
if (!customElements.get("facets-section")) customElements.define("facets-section", FacetsSection);
