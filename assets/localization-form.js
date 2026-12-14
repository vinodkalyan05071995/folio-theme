/* Submits the localization form when a selector changes; the submit button
   stays visible for keyboard users who prefer an explicit action. */
class LocalizationForm extends HTMLElement {
  connectedCallback() {
    this.form = this.querySelector('form');
    this.addEventListener('change', this.#onChange);
  }

  disconnectedCallback() {
    this.removeEventListener('change', this.#onChange);
  }

  #onChange = (event) => {
    if (!(event.target instanceof HTMLSelectElement)) return;
    this.form?.requestSubmit();
  };
}

if (!customElements.get('localization-form')) customElements.define('localization-form', LocalizationForm);
