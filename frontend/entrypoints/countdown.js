/* Counts down to a merchant-set end time. Never restarts or loops. */
import { strings } from '@theme';

class CountdownTimer extends HTMLElement {
  #timer = null;
  #lastAnnounced = -1;

  connectedCallback() {
    this.end = Number(this.getAttribute('end')) * 1000;
    if (!this.end || this.hasAttribute('ended')) return;
    this.#tick();
    this.#timer = setInterval(() => this.#tick(), 1000);
  }

  disconnectedCallback() {
    clearInterval(this.#timer);
  }

  #tick() {
    const remaining = Math.max(0, this.end - Date.now());
    if (remaining === 0) {
      this.#finish();
      return;
    }
    const parts = {
      days: Math.floor(remaining / 86400000),
      hours: Math.floor(remaining / 3600000) % 24,
      minutes: Math.floor(remaining / 60000) % 60,
      seconds: Math.floor(remaining / 1000) % 60,
    };
    for (const [unit, value] of Object.entries(parts)) {
      const node = this.querySelector(`[unit-value="${unit}"]`);
      if (node) node.textContent = String(value).padStart(2, '0');
    }
    // Screen readers get one update per minute, not every second.
    const totalMinutes = Math.floor(remaining / 60000);
    if (totalMinutes !== this.#lastAnnounced) {
      this.#lastAnnounced = totalMinutes;
      const announce = this.querySelector('[timer-announce]');
      const template = strings().countdownRemaining;
      if (announce && template) {
        announce.textContent = template
          .replace('[days]', parts.days)
          .replace('[hours]', parts.hours)
          .replace('[minutes]', parts.minutes);
      }
    }
  }

  #finish() {
    clearInterval(this.#timer);
    if (this.getAttribute('after-end') === 'hide' && !window.Shopify?.designMode) {
      this.closest('.countdown')?.setAttribute('hidden', '');
      return;
    }
    this.querySelector('[timer-units]')?.setAttribute('hidden', '');
    this.querySelector('[timer-ended]')?.removeAttribute('hidden');
  }
}

if (!customElements.get('countdown-timer')) customElements.define('countdown-timer', CountdownTimer);
