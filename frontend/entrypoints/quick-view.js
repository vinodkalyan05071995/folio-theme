/* Opens product quick view: fetches the quick-view section for the product URL. */
import { cart, closeDialog, EVENTS, on, openDialog, strings } from '@theme';

const dialog = document.getElementById('quick-view');
const body = dialog?.querySelector('[quick-view-body]');
const status = dialog?.querySelector('[quick-view-status]');
const cache = new Map();
let abort = null;
let productInfoLoaded = null;

function loadProductInfo() {
  productInfoLoaded ||= import(dialog.getAttribute('product-info-src'));
  return productInfoLoaded;
}

async function fetchView(productUrl) {
  if (cache.has(productUrl)) return cache.get(productUrl).cloneNode(true);
  abort?.abort();
  abort = new AbortController();
  const url = new URL(productUrl, window.location.origin);
  url.searchParams.set('section_id', 'quick-view');
  const response = await fetch(url, { signal: abort.signal });
  if (!response.ok) throw new Error(String(response.status));
  const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
  const content = doc.querySelector('[quick-view-content]');
  if (!content) throw new Error('missing content');
  cache.set(productUrl, content.cloneNode(true));
  return content;
}

async function open(trigger) {
  if (!dialog || !body) return;
  body.replaceChildren();
  body.setAttribute('aria-busy', 'true');
  status.textContent = strings().loading || '';
  openDialog('quick-view', trigger);

  try {
    const [content] = await Promise.all([fetchView(trigger.getAttribute('product-url')), loadProductInfo()]);
    body.replaceChildren(document.adoptNode(content));
    status.textContent = '';
    // On phones the title sits below the gallery; scrolling to it would hide the image.
    body.querySelector('#QuickViewTitle')?.focus({ preventScroll: true });
  } catch (error) {
    if (error.name === 'AbortError') return;
    // Fall back to the product page when the view can't load.
    window.location.href = trigger.getAttribute('product-url');
  } finally {
    body.setAttribute('aria-busy', 'false');
  }
}

document.addEventListener('click', (event) => {
  const trigger = event.target.closest('[quick-view-open]');
  if (!trigger) return;
  event.preventDefault();
  open(trigger);
});

/* A card has no cart region of its own, so a failed add is shown beside the control that caused it. */
function setAddError(button, message = '') {
  const region = document.getElementById(button?.getAttribute('aria-describedby'));
  if (!region) return;
  region.textContent = message;
  region.hidden = !message;
}

/* Card options panel: the "View options" bar opens an in-card picker with its own add button.
   Variants resolve client-side from the JSON the card ships. */
function optionsPanel(el) {
  return el?.closest('.product-card')?.querySelector('[card-options]');
}

function closeOptions(panel) {
  if (!panel || panel.hidden) return;
  panel.hidden = true;
  setAddError(panel.querySelector('[card-options-add]'));
  panel.closest('.product-card')?.querySelector('[card-options-toggle]')?.setAttribute('aria-expanded', 'false');
}

function closeAllOptions(except) {
  for (const panel of document.querySelectorAll('[card-options]:not([hidden])')) {
    if (panel !== except) closeOptions(panel);
  }
}

function selectedVariant(panel) {
  let variants = [];
  try {
    variants = JSON.parse(panel.querySelector('[card-options-variants]')?.textContent || '[]');
  } catch {
    return null;
  }
  const groups = [...panel.querySelectorAll('[card-options-group]')];
  groups.sort((a, b) => Number(a.getAttribute('option-position')) - Number(b.getAttribute('option-position')));
  const chosen = groups.map((group) => group.querySelector('[card-options-input]:checked')?.value);
  return variants.find((variant) => variant.options.every((value, index) => value === chosen[index])) || null;
}

function syncOptions(panel) {
  const text = strings();
  for (const group of panel.querySelectorAll('[card-options-group]')) {
    const label = group.querySelector('[card-options-selected]');
    const checked = group.querySelector('[card-options-input]:checked');
    if (label && checked) label.textContent = checked.value;
  }
  const variant = selectedVariant(panel);
  const idInput = panel.querySelector('[card-options-id]');
  const current = panel.querySelector('[card-options-current]');
  const compare = panel.querySelector('[card-options-compare]');
  const button = panel.querySelector('[card-options-add]');
  const label = panel.querySelector('[card-options-label]');
  setAddError(button);
  if (!variant) {
    button.disabled = true;
    if (label) label.textContent = text.unavailable || '';
    return;
  }
  if (idInput) idInput.value = String(variant.id);
  if (current) current.textContent = variant.price;
  if (compare) {
    compare.hidden = !variant.compare;
    if (variant.compare) compare.textContent = variant.compare;
  }
  button.disabled = !variant.available;
  if (label) label.textContent = variant.available ? text.addToCart || '' : text.soldOut || '';
}

document.addEventListener('click', (event) => {
  const toggle = event.target.closest('[card-options-toggle]');
  if (toggle) {
    event.preventDefault();
    const panel = document.getElementById(toggle.getAttribute('aria-controls'));
    if (!panel) return;
    const willOpen = panel.hidden;
    closeAllOptions(panel);
    panel.hidden = !willOpen;
    toggle.setAttribute('aria-expanded', String(willOpen));
    if (willOpen) panel.querySelector('[card-options-input]:checked, [card-options-input]')?.focus();
    return;
  }
  const closer = event.target.closest('[card-options-close]');
  if (closer) {
    const panel = optionsPanel(closer);
    closeOptions(panel);
    panel?.closest('.product-card')?.querySelector('[card-options-toggle]')?.focus();
    return;
  }
  if (!event.target.closest('[card-options]')) closeAllOptions();
});

document.addEventListener('change', (event) => {
  if (!event.target.hasAttribute?.('card-options-input')) return;
  const panel = optionsPanel(event.target);
  if (panel) syncOptions(panel);
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const panel = event.target.closest?.('[card-options]');
  if (!panel) return;
  closeOptions(panel);
  panel.closest('.product-card')?.querySelector('[card-options-toggle]')?.focus();
});

document.addEventListener('submit', async (event) => {
  const form = event.target.closest('[card-options-form]');
  if (!form) return;
  event.preventDefault();
  const button = form.querySelector('[card-options-add]');
  if (button.disabled) return;
  const formData = new FormData();
  formData.set('id', form.querySelector('[card-options-id]').value);
  formData.set('quantity', '1');
  setAddError(button);
  button.setAttribute('aria-busy', 'true');
  button.disabled = true;
  try {
    await cart.addForm(formData, button);
    closeOptions(form.closest('[card-options]'));
  } catch (error) {
    setAddError(button, error.message);
  } finally {
    button.removeAttribute('aria-busy');
    button.disabled = false;
  }
});

/* Quick add: a single-variant product goes straight into the cart; products with
   options open quick view so the shopper can choose. */
document.addEventListener('click', async (event) => {
  const trigger = event.target.closest('[quick-add]');
  if (!trigger || trigger.disabled) return;
  event.preventDefault();
  const variantId = trigger.getAttribute('variant-id');
  if (!variantId) {
    open(trigger);
    return;
  }
  const formData = new FormData();
  formData.set('id', variantId);
  formData.set('quantity', '1');
  setAddError(trigger);
  trigger.setAttribute('aria-busy', 'true');
  try {
    await cart.addForm(formData, trigger);
  } catch (error) {
    setAddError(trigger, error.message);
  } finally {
    trigger.removeAttribute('aria-busy');
  }
});

dialog?.addEventListener('close', () => {
  abort?.abort();
  for (const video of body.querySelectorAll('video')) video.pause();
  body.replaceChildren();
});

// The cart drawer takes over after an add from quick view. The drawer is already
// open by now, so hand focus to it: closing a dialog would return focus to the card.
on(EVENTS.cartUpdated, (event) => {
  if (event.detail.action !== 'add' || !dialog?.open) return;
  closeDialog(dialog);
  const drawer = document.getElementById('cart-drawer');
  if (drawer?.open) drawer.querySelector('[close-dialog]')?.focus();
});
