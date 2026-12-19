// frontend/entrypoints/theme.js
var config = window.Folio || {
	routes: {},
	strings: {}
};
/** Event names used across components. */
var EVENTS = {
	cartUpdated: "folio:cart-updated",
	cartError: "folio:cart-error",
	variantChanged: "folio:variant-changed"
};
function emit(name, detail = {}) {
	document.dispatchEvent(new CustomEvent(name, { detail }));
}
function on(name, handler) {
	document.addEventListener(name, handler);
	return () => document.removeEventListener(name, handler);
}
function routeUrl(key) {
	return config.routes[key] || "/";
}
function strings() {
	return config.strings;
}
function debounce(fn, wait = 250) {
	let timer;
	return (...args) => {
		clearTimeout(timer);
		timer = setTimeout(() => fn(...args), wait);
	};
}
function prefersReducedMotion() {
	return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
/** Minimal money formatter for prices worked out in the browser. */
function formatMoney(cents, format) {
	const value = Number(cents) / 100;
	const pattern = /\{\{\s*(\w+)\s*\}\}/;
	const match = format.match(pattern);
	const key = match ? match[1] : "amount";
	const withDelimiters = (decimals, thousands, decimal) => {
		const fixed = value.toFixed(decimals).split(".");
		const whole = fixed[0].replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
		return fixed[1] ? `${whole}${decimal}${fixed[1]}` : whole;
	};
	const formats = {
		amount: () => withDelimiters(2, ",", "."),
		amount_no_decimals: () => withDelimiters(0, ",", "."),
		amount_with_comma_separator: () => withDelimiters(2, ".", ","),
		amount_no_decimals_with_comma_separator: () => withDelimiters(0, ".", ","),
		amount_with_apostrophe_separator: () => withDelimiters(2, "'", "."),
		amount_with_space_separator: () => withDelimiters(2, " ", ",")
	};
	return format.replace(pattern, (formats[key] || formats.amount)());
}
/** Lets mouse users drag a scroll-snap track. Touch and trackpads already swipe natively. */
function dragToScroll(track) {
	let startX = 0;
	let startLeft = 0;
	let dragging = false;
	const squelchClick = (event) => {
		event.preventDefault();
		event.stopPropagation();
	};
	const onMove = (event) => {
		const delta = event.clientX - startX;
		if (!dragging && Math.abs(delta) > 4) {
			dragging = true;
			track.setPointerCapture(event.pointerId);
			track.setAttribute("dragging", "");
		}
		if (dragging) track.scrollLeft = startLeft - delta;
	};
	const onUp = () => {
		track.removeEventListener("pointermove", onMove);
		track.removeEventListener("pointerup", onUp);
		track.removeEventListener("pointercancel", onUp);
		if (!dragging) return;
		dragging = false;
		track.removeAttribute("dragging");
		track.addEventListener("click", squelchClick, {
			capture: true,
			once: true
		});
		setTimeout(() => track.removeEventListener("click", squelchClick, { capture: true }), 0);
	};
	track.addEventListener("dragstart", (event) => event.preventDefault());
	track.addEventListener("pointerdown", (event) => {
		if (event.pointerType !== "mouse" || event.button !== 0) return;
		startX = event.clientX;
		startLeft = track.scrollLeft;
		track.addEventListener("pointermove", onMove);
		track.addEventListener("pointerup", onUp);
		track.addEventListener("pointercancel", onUp);
	});
}
/** Fetches sections via the Section Rendering API and returns a map of id → Document. */
async function fetchSections(url, sectionIds, signal) {
	const target = new URL(url, window.location.origin);
	target.searchParams.set("sections", sectionIds.join(","));
	const response = await fetch(target, { signal });
	if (!response.ok) throw new Error(`Section request failed: ${response.status}`);
	return parseSections(await response.json());
}
function parseSections(json) {
	const parser = new DOMParser();
	const docs = {};
	for (const [id, html] of Object.entries(json || {})) if (html) docs[id] = parser.parseFromString(html, "text/html");
	return docs;
}
/** Section ids that re-render after any cart change; components register theirs. */
var cartSections = /* @__PURE__ */ new Set();
function registerCartSection(id) {
	if (id) cartSections.add(id);
}
async function cartRequest(path, body) {
	const sections = [...cartSections];
	const payload = sections.length ? {
		...body,
		sections,
		sections_url: window.location.pathname
	} : body;
	const response = await fetch(`${routeUrl(path)}.js`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Accept: "application/json"
		},
		body: JSON.stringify(payload)
	});
	const json = await response.json();
	if (!response.ok || json.status) {
		const message = json.description || json.message || strings().cartError;
		emit(EVENTS.cartError, { message });
		throw new Error(message);
	}
	return json;
}
var cart = {
	/** Adds a FormData (from a product form) to the cart. */
	async addForm(formData, source) {
		const sections = [...cartSections];
		if (sections.length) {
			formData.set("sections", sections.join(","));
			formData.set("sections_url", window.location.pathname);
		}
		let json = {};
		let ok = false;
		try {
			const response = await fetch(`${routeUrl("cart_add_url")}.js`, {
				method: "POST",
				headers: {
					Accept: "application/json",
					"X-Requested-With": "XMLHttpRequest"
				},
				body: formData
			});
			json = await response.json();
			ok = response.ok && !json.status;
		} catch {}
		if (!ok) {
			const message = json.description || json.message || strings().cartError;
			emit(EVENTS.cartError, {
				message,
				source
			});
			throw new Error(message);
		}
		emit(EVENTS.cartUpdated, {
			action: "add",
			item: json,
			sections: parseSections(json.sections),
			source
		});
		if (window.Folio?.cartType === "page") window.location.href = routeUrl("cart_url");
		return json;
	},
	async change(line, quantity, source) {
		const json = await cartRequest("cart_change_url", {
			line,
			quantity
		});
		emit(EVENTS.cartUpdated, {
			action: "change",
			cart: json,
			sections: parseSections(json.sections),
			source
		});
		return json;
	},
	async update(updates, source) {
		const json = await cartRequest("cart_update_url", updates);
		emit(EVENTS.cartUpdated, {
			action: "update",
			cart: json,
			sections: parseSections(json.sections),
			source
		});
		return json;
	}
};
document.addEventListener("click", async (event) => {
	const button = event.target.closest?.("[mini-add]");
	if (!button) return;
	event.preventDefault();
	if (button.getAttribute("aria-disabled") === "true") return;
	const error = document.getElementById(button.getAttribute("aria-describedby"));
	const formData = new FormData();
	formData.set("id", button.getAttribute("variant-id"));
	formData.set("quantity", "1");
	if (error) {
		error.textContent = "";
		error.hidden = true;
	}
	button.setAttribute("aria-busy", "true");
	button.setAttribute("aria-disabled", "true");
	try {
		await cart.addForm(formData, button);
		button.setAttribute("added", "");
		setTimeout(() => button.removeAttribute("added"), 1500);
	} catch (reason) {
		if (error) {
			error.hidden = false;
			requestAnimationFrame(() => {
				error.textContent = reason.message;
			});
		}
	} finally {
		button.removeAttribute("aria-busy");
		button.removeAttribute("aria-disabled");
	}
});
function openDialog(id, opener) {
	const dialog = document.getElementById(id);
	if (!dialog || dialog.open) return dialog;
	dialog.showModal();
	if (opener) {
		opener.setAttribute("aria-expanded", "true");
		dialog.addEventListener("close", () => opener.setAttribute("aria-expanded", "false"), { once: true });
	}
	return dialog;
}
/** Plays the dialog's exit animation (the [closing] styles) before closing it. */
function closeDialog(dialog) {
	if (!dialog?.open || dialog.hasAttribute("closing")) return;
	if (prefersReducedMotion()) {
		dialog.close();
		return;
	}
	dialog.setAttribute("closing", "");
	let done = false;
	const finish = () => {
		if (done) return;
		done = true;
		dialog.removeAttribute("closing");
		dialog.close();
	};
	dialog.addEventListener("animationend", finish, { once: true });
	setTimeout(finish, 400);
}
document.addEventListener("click", (event) => {
	const opener = event.target.closest("[open-dialog]");
	if (opener) {
		if (openDialog(opener.getAttribute("open-dialog"), opener)) event.preventDefault();
		return;
	}
	const closer = event.target.closest("[close-dialog]");
	if (closer) {
		closeDialog(closer.closest("dialog"));
		return;
	}
	if (event.target instanceof HTMLDialogElement && event.target.hasAttribute("light-dismiss")) closeDialog(event.target);
});
document.addEventListener("cancel", (event) => {
	if (!(event.target instanceof HTMLDialogElement) || event.target.hasAttribute("no-dismiss")) return;
	if (prefersReducedMotion()) return;
	event.preventDefault();
	closeDialog(event.target);
}, true);
document.addEventListener("click", (event) => {
	const summary = event.target.closest("summary");
	const details = summary?.parentElement;
	if (!details?.hasAttribute("details-animate") || prefersReducedMotion()) return;
	event.preventDefault();
	if (details.getAnimations().length) return;
	const closedHeight = `${summary.offsetHeight}px`;
	details.style.overflow = "hidden";
	if (details.open) {
		const openHeight = `${details.offsetHeight}px`;
		details.animate({ height: [openHeight, closedHeight] }, {
			duration: 220,
			easing: "cubic-bezier(0.4, 0, 0.2, 1)"
		}).finished.then(() => {
			details.open = false;
			details.style.overflow = "";
		});
	} else {
		details.style.height = closedHeight;
		details.open = true;
		const openHeight = `${details.scrollHeight}px`;
		details.style.height = "";
		details.animate({ height: [closedHeight, openHeight] }, {
			duration: 260,
			easing: "cubic-bezier(0.2, 0, 0, 1)"
		}).finished.then(() => {
			details.style.overflow = "";
		});
	}
});
var QuantityInput = class extends HTMLElement {
	connectedCallback() {
		this.input = this.querySelector("input");
		this.addEventListener("click", this.#onClick);
	}
	disconnectedCallback() {
		this.removeEventListener("click", this.#onClick);
	}
	#onClick = (event) => {
		const button = event.target.closest("[qty-step]");
		if (!button || !this.input) return;
		event.preventDefault();
		const step = Number(this.input.step) || 1;
		const min = Number(this.input.min) || 0;
		const max = this.input.max ? Number(this.input.max) : Number.POSITIVE_INFINITY;
		const delta = button.getAttribute("qty-step") === "down" ? -step : step;
		const next = Math.min(max, Math.max(min, (Number(this.input.value) || 0) + delta));
		if (next === Number(this.input.value)) return;
		this.input.value = String(next);
		this.input.dispatchEvent(new Event("change", { bubbles: true }));
	};
};
if (!customElements.get("quantity-input")) customElements.define("quantity-input", QuantityInput);
function announce(message) {
	const region = document.getElementById("live-region");
	if (!region) return;
	region.textContent = "";
	requestAnimationFrame(() => {
		region.textContent = message;
	});
}
function measureHeader() {
	const header = document.querySelector("[site-header]");
	if (header) document.documentElement.style.setProperty("--header-height", `${header.offsetHeight}px`);
}
measureHeader();
window.addEventListener("resize", debounce(measureHeader, 150));
document.addEventListener("shopify:section:load", measureHeader);
export { EVENTS, announce, cart, closeDialog, debounce, dragToScroll, emit, fetchSections, formatMoney, on, openDialog, prefersReducedMotion, registerCartSection, routeUrl, strings };
