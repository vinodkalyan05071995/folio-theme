/* Age gate and newsletter popup. Both use native <dialog> for focus handling. */

function getStored(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function setStored(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage blocked: the overlay may show again next visit.
  }
}

function getCookie(name) {
  return document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`))
    ?.split('=')[1];
}

function inEditorPreview(el) {
  return window.Shopify?.designMode && el.getAttribute('preview') === 'true';
}

class AgeGate extends HTMLElement {
  #confirmed = false;

  connectedCallback() {
    this.dialog = this.querySelector('[age-dialog]');
    if (!this.dialog) return;
    if (window.Shopify?.designMode && !inEditorPreview(this)) return;
    if (!window.Shopify?.designMode && getCookie('folio_age_ok') === '1') return;

    // The age gate cannot be dismissed with Escape; a choice is required.
    this.dialog.addEventListener('cancel', (event) => event.preventDefault());
    // Browsers let a second Escape or Back gesture through, so reopen until there is an answer.
    this.dialog.addEventListener('close', () => {
      if (!this.#confirmed && this.isConnected) this.dialog.showModal();
    });
    this.addEventListener('click', this.#onClick);
    this.dialog.showModal();
  }

  disconnectedCallback() {
    this.removeEventListener('click', this.#onClick);
  }

  /* The dialog's accessible name follows whichever panel is showing. */
  #labelBy(panel) {
    const title = panel?.querySelector('h2[id]');
    if (title) this.dialog.setAttribute('aria-labelledby', title.id);
  }

  #onClick = (event) => {
    const ask = this.querySelector('[age-ask]');
    const declined = this.querySelector('[age-declined]');
    if (event.target.closest('[age-confirm]')) {
      const days = Number(this.getAttribute('days')) || 30;
      if (!window.Shopify?.designMode) {
        // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API is missing in Safari and Firefox.
        document.cookie = `folio_age_ok=1; max-age=${days * 86400}; path=/; SameSite=Lax`;
      }
      this.#confirmed = true;
      this.dialog.close();
    } else if (event.target.closest('[age-decline]')) {
      ask.hidden = true;
      declined.hidden = false;
      this.#labelBy(declined);
      declined.focus();
    } else if (event.target.closest('[age-back]')) {
      declined.hidden = true;
      this.#labelBy(ask);
      ask.hidden = false;
      this.querySelector('[age-confirm]')?.focus();
    }
  };
}

class NewsletterPopup extends HTMLElement {
  #timer = null;

  connectedCallback() {
    this.dialog = this.querySelector('[popup-dialog]');
    if (!this.dialog) return;
    this.key = 'folio:newsletter-popup';
    this.dialog.addEventListener('close', () => setStored(this.key, String(Date.now())));

    // After a submit the page reloads; show the result right away.
    if (this.querySelector('[popup-success], [popup-error]')) {
      this.#show(true);
      return;
    }

    if (window.Shopify?.designMode) {
      if (inEditorPreview(this)) this.dialog.show();
      return;
    }

    const last = Number(getStored(this.key)) || 0;
    const days = Number(this.getAttribute('days')) || 14;
    if (Date.now() - last < days * 86400000) return;
    if (document.querySelector('age-gate dialog[open]')) return;

    const delay = (Number(this.getAttribute('delay')) || 0) * 1000;
    this.#timer = setTimeout(() => this.#show(), delay);
    if (this.getAttribute('on-exit') === 'true') document.addEventListener('mouseout', this.#onExit);
  }

  disconnectedCallback() {
    clearTimeout(this.#timer);
    document.removeEventListener('mouseout', this.#onExit);
  }

  #onExit = (event) => {
    if (!event.relatedTarget && event.clientY <= 0) this.#show();
  };

  #show(force = false) {
    clearTimeout(this.#timer);
    document.removeEventListener('mouseout', this.#onExit);
    if (this.dialog.open) return;
    if (!force && document.querySelector('dialog[open]')) return;
    this.dialog.showModal();
  }
}

if (!customElements.get('age-gate')) customElements.define('age-gate', AgeGate);
if (!customElements.get('newsletter-popup')) customElements.define('newsletter-popup', NewsletterPopup);

document.addEventListener('shopify:section:select', (event) => {
  event.target.querySelector?.('[popup-dialog]:not([open])')?.show();
});
document.addEventListener('shopify:section:deselect', (event) => {
  event.target.querySelector?.('[popup-dialog][open]')?.close();
});
