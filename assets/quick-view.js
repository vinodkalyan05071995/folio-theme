import { EVENTS, cart, closeDialog, on, openDialog, strings } from "theme/theme";
// frontend/entrypoints/quick-view.js
var dialog = document.getElementById("quick-view");
var body = dialog?.querySelector("[quick-view-body]");
var status = dialog?.querySelector("[quick-view-status]");
var cache = /* @__PURE__ */ new Map();
var abort = null;
var productInfoLoaded = null;
function loadProductInfo() {
	productInfoLoaded ||= import(dialog.getAttribute("product-info-src"));
	return productInfoLoaded;
}
async function fetchView(productUrl) {
	if (cache.has(productUrl)) return cache.get(productUrl).cloneNode(true);
	abort?.abort();
	abort = new AbortController();
	const url = new URL(productUrl, window.location.origin);
	url.searchParams.set("section_id", "quick-view");
	const response = await fetch(url, { signal: abort.signal });
	if (!response.ok) throw new Error(String(response.status));
	const content = new DOMParser().parseFromString(await response.text(), "text/html").querySelector("[quick-view-content]");
	if (!content) throw new Error("missing content");
	cache.set(productUrl, content.cloneNode(true));
	return content;
}
async function open(trigger) {
	if (!dialog || !body) return;
	body.replaceChildren();
	body.setAttribute("aria-busy", "true");
	status.textContent = strings().loading || "";
	openDialog("quick-view", trigger);
	try {
		const [content] = await Promise.all([fetchView(trigger.getAttribute("product-url")), loadProductInfo()]);
		body.replaceChildren(document.adoptNode(content));
		status.textContent = "";
		body.querySelector("#QuickViewTitle")?.focus({ preventScroll: true });
	} catch (error) {
		if (error.name === "AbortError") return;
		window.location.href = trigger.getAttribute("product-url");
	} finally {
		body.setAttribute("aria-busy", "false");
	}
}
document.addEventListener("click", (event) => {
	const trigger = event.target.closest("[quick-view-open]");
	if (!trigger) return;
	event.preventDefault();
	open(trigger);
});
function setAddError(button, message = "") {
	const region = document.getElementById(button?.getAttribute("aria-describedby"));
	if (!region) return;
	if (!message) {
		region.textContent = "";
		region.hidden = true;
		return;
	}
	region.hidden = false;
	requestAnimationFrame(() => {
		region.textContent = message;
	});
}
var addedTimers = /* @__PURE__ */ new WeakMap();
function showAdded(button) {
	clearTimeout(addedTimers.get(button));
	button.setAttribute("added", "");
	addedTimers.set(button, setTimeout(() => button.removeAttribute("added"), 1500));
}
function optionsPanel(el) {
	return el?.closest("[product-card]")?.querySelector("[card-options]");
}
function closeOptions(panel) {
	if (!panel || panel.hidden) return;
	panel.hidden = true;
	setAddError(panel.querySelector("[card-options-add]"));
	panel.closest("[product-card]")?.querySelector("[card-options-toggle]")?.setAttribute("aria-expanded", "false");
}
function closeAllOptions(except) {
	for (const panel of document.querySelectorAll("[card-options]:not([hidden])")) if (panel !== except) closeOptions(panel);
}
function selectedVariant(panel) {
	let variants = [];
	try {
		variants = JSON.parse(panel.querySelector("[card-options-variants]")?.textContent || "[]");
	} catch {
		return null;
	}
	const groups = [...panel.querySelectorAll("[card-options-group]")];
	groups.sort((a, b) => Number(a.getAttribute("option-position")) - Number(b.getAttribute("option-position")));
	const chosen = groups.map((group) => group.querySelector("[card-options-input]:checked")?.value);
	return variants.find((variant) => variant.options.every((value, index) => value === chosen[index])) || null;
}
function syncOptions(panel) {
	const text = strings();
	for (const group of panel.querySelectorAll("[card-options-group]")) {
		const label = group.querySelector("[card-options-selected]");
		const checked = group.querySelector("[card-options-input]:checked");
		if (label && checked) label.textContent = checked.value;
	}
	const variant = selectedVariant(panel);
	const idInput = panel.querySelector("[card-options-id]");
	const current = panel.querySelector("[card-options-current]");
	const compare = panel.querySelector("[card-options-compare]");
	const button = panel.querySelector("[card-options-add]");
	const label = panel.querySelector("[card-options-label]");
	setAddError(button);
	if (!variant) {
		button.disabled = true;
		if (label) label.textContent = text.unavailable || "";
		return;
	}
	if (idInput) idInput.value = String(variant.id);
	if (current) current.textContent = variant.price;
	if (compare) {
		compare.hidden = !variant.compare;
		if (variant.compare) compare.textContent = variant.compare;
	}
	button.disabled = !variant.available;
	if (label) label.textContent = variant.available ? text.addToCart || "" : text.soldOut || "";
}
document.addEventListener("click", (event) => {
	const toggle = event.target.closest("[card-options-toggle]");
	if (toggle) {
		event.preventDefault();
		const panel = document.getElementById(toggle.getAttribute("aria-controls"));
		if (!panel) return;
		const willOpen = panel.hidden;
		closeAllOptions(panel);
		panel.hidden = !willOpen;
		toggle.setAttribute("aria-expanded", String(willOpen));
		if (willOpen) (panel.querySelector("[card-options-input]:checked") || panel.querySelector("[card-options-input]"))?.focus();
		return;
	}
	const closer = event.target.closest("[card-options-close]");
	if (closer) {
		const panel = optionsPanel(closer);
		closeOptions(panel);
		panel?.closest("[product-card]")?.querySelector("[card-options-toggle]")?.focus();
		return;
	}
	if (!event.target.closest("[card-options]")) closeAllOptions();
});
document.addEventListener("change", (event) => {
	if (!event.target.hasAttribute?.("card-options-input")) return;
	const panel = optionsPanel(event.target);
	if (panel) syncOptions(panel);
});
document.addEventListener("keydown", (event) => {
	if (event.key !== "Escape") return;
	const panel = event.target.closest?.("[card-options]");
	if (!panel) return;
	closeOptions(panel);
	panel.closest("[product-card]")?.querySelector("[card-options-toggle]")?.focus();
});
document.addEventListener("submit", async (event) => {
	const form = event.target.closest("[card-options-form]");
	if (!form) return;
	event.preventDefault();
	const button = form.querySelector("[card-options-add]");
	if (button.disabled) return;
	const formData = new FormData();
	formData.set("id", form.querySelector("[card-options-id]").value);
	formData.set("quantity", "1");
	setAddError(button);
	button.setAttribute("aria-busy", "true");
	button.disabled = true;
	try {
		await cart.addForm(formData, button);
		closeOptions(form.closest("[card-options]"));
	} catch (error) {
		setAddError(button, error.message);
	} finally {
		button.removeAttribute("aria-busy");
		button.disabled = false;
	}
});
document.addEventListener("click", async (event) => {
	const trigger = event.target.closest("[quick-add]");
	if (!trigger) return;
	event.preventDefault();
	if (trigger.getAttribute("aria-disabled") === "true") return;
	const variantId = trigger.getAttribute("variant-id");
	if (!variantId) {
		open(trigger);
		return;
	}
	const formData = new FormData();
	formData.set("id", variantId);
	formData.set("quantity", "1");
	setAddError(trigger);
	trigger.setAttribute("aria-busy", "true");
	trigger.setAttribute("aria-disabled", "true");
	try {
		await cart.addForm(formData, trigger);
		showAdded(trigger);
	} catch (error) {
		setAddError(trigger, error.message);
	} finally {
		trigger.removeAttribute("aria-busy");
		trigger.removeAttribute("aria-disabled");
	}
});
var swatchData = /* @__PURE__ */ new WeakMap();
var originalImages = /* @__PURE__ */ new WeakMap();
function swatchPayload(card) {
	if (!swatchData.has(card)) {
		let data = [];
		try {
			data = JSON.parse(card.querySelector("[card-swatch-data]")?.textContent || "[]");
		} catch {
			data = [];
		}
		swatchData.set(card, data);
	}
	return swatchData.get(card);
}
function selectSwatch(swatch) {
	const card = swatch.closest("[product-card]");
	const group = swatch.closest("[card-swatches]");
	if (!card || !group) return;
	for (const item of group.querySelectorAll("[card-swatch]")) {
		const selected = item === swatch;
		item.setAttribute("aria-checked", String(selected));
		item.tabIndex = selected ? 0 : -1;
	}
	const data = swatchPayload(card)[Number(swatch.getAttribute("swatch-index"))];
	if (!data) return;
	const image = card.querySelector("[card-media] > img");
	if (image) {
		if (!originalImages.has(image)) originalImages.set(image, {
			src: image.getAttribute("src"),
			srcset: image.getAttribute("srcset") || "",
			alt: image.alt
		});
		const next = data.image || originalImages.get(image);
		image.srcset = next.srcset;
		image.src = next.src;
		image.alt = next.alt;
		card.querySelector("[card-second-image]")?.remove();
	}
	const row = card.querySelector("[card-price]");
	if (row && data.price) {
		const template = document.createElement("template");
		template.innerHTML = data.price;
		row.replaceWith(template.content);
	}
	const add = card.querySelector("[quick-add]");
	if (add) {
		setAddError(add);
		add.setAttribute("product-url", data.url);
		if (add.hasAttribute("variant-id")) {
			add.setAttribute("variant-id", String(data.id));
			add.hidden = !data.available;
		}
	}
	card.querySelector("[quick-view-open]")?.setAttribute("product-url", data.url);
}
document.addEventListener("click", (event) => {
	const swatch = event.target.closest("[card-swatch]");
	if (swatch) selectSwatch(swatch);
});
document.addEventListener("keydown", (event) => {
	const swatch = event.target.closest?.("[card-swatch]");
	if (!swatch) return;
	const group = swatch.closest("[card-swatches]");
	const items = [...group.querySelectorAll("[card-swatch]")].filter((item) => item.checkVisibility());
	const index = items.indexOf(swatch);
	const flip = getComputedStyle(group).direction === "rtl" ? -1 : 1;
	let next = null;
	switch (event.key) {
		case "ArrowRight":
			next = items[(index + flip + items.length) % items.length];
			break;
		case "ArrowLeft":
			next = items[(index - flip + items.length) % items.length];
			break;
		case "ArrowDown":
			next = items[(index + 1) % items.length];
			break;
		case "ArrowUp":
			next = items[(index - 1 + items.length) % items.length];
			break;
		case "Home":
			next = items[0];
			break;
		case "End":
			next = items[items.length - 1];
			break;
		default: return;
	}
	event.preventDefault();
	if (!next) return;
	next.focus();
	selectSwatch(next);
});
dialog?.addEventListener("close", () => {
	abort?.abort();
	for (const video of body.querySelectorAll("video")) video.pause();
	body.replaceChildren();
});
on(EVENTS.cartUpdated, (event) => {
	if (event.detail.action !== "add" || !dialog?.open) return;
	closeDialog(dialog);
	const drawer = document.getElementById("cart-drawer");
	if (drawer?.open) drawer.querySelector("[close-dialog]")?.focus();
});
