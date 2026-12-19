/* <countdown-timer>, rendered by blocks/_countdown.liquid. Counts down to a merchant-set end time; never restarts or loops. */
import { strings } from '@theme';

class CountdownTimer extends HTMLElement {
  #timer = null;
  #lastAnnounced = -1;

  connectedCallback() {
    this.end = Number(this.getAttribute('end')) * 1000;
    // Visitor time zone: build the target from numeric parts, which every browser reads the same way.
    const local = this.getAttribute('end-local');
    if (local) {
      const [year, month, day, hour, minute] = local.split(',').map(Number);
      this.end = new Date(year, month - 1, day, hour, minute).getTime();
    }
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
      const units = strings().countdownUnits;
      if (announce && template && units) {
        const phrase = (unit) => (parts[unit] === 1 ? units[unit].one : units[unit].other).replace('[n]', parts[unit]);
        announce.textContent = template
          .replace('[days]', phrase('days'))
          .replace('[hours]', phrase('hours'))
          .replace('[minutes]', phrase('minutes'));
      }
    }
  }

  #finish() {
    clearInterval(this.#timer);
    // The block hides itself; a section that should go with it matches [countdown-ended-hide] in CSS.
    if (this.getAttribute('after-end') === 'hide' && !window.Shopify?.designMode) {
      this.setAttribute('countdown-ended-hide', '');
      this.hidden = true;
      return;
    }
    this.querySelector('[timer-units]')?.setAttribute('hidden', '');
    this.querySelector('[timer-lead]')?.setAttribute('hidden', '');
    this.querySelector('[timer-ended]')?.removeAttribute('hidden');
    const announce = this.querySelector('[timer-announce]');
    if (announce) announce.textContent = '';
  }
}

if (!customElements.get('countdown-timer')) customElements.define('countdown-timer', CountdownTimer);
