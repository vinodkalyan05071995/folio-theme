import { prefersReducedMotion } from '@theme';
import { SliderBase } from './slider-base.js';

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

/** Hero slideshow: the slider base plus autoplay, background video and hidden off-screen slides. */
class SlideShow extends SliderBase {
  static hooks = {
    track: 'slides-track',
    item: 'slide',
    prev: 'slide-prev',
    next: 'slide-next',
    dot: 'slide-dot',
    dots: 'slide-dots',
  };

  #timer = null;
  #paused = false;
  #hovering = false;
  #focused = false;
  #visible = false;
  #observer = null;

  get loop() {
    return true;
  }

  onInit() {
    const { signal } = this;
    this.toggle = this.querySelector('[play-toggle]');
    this.interval = Number(this.getAttribute('autoplay')) || 0;
    this.toggle?.addEventListener('click', () => this.#setPaused(!this.#paused), { signal });

    this.addEventListener('mouseenter', () => this.#hold('hovering', true), { signal });
    this.addEventListener('mouseleave', () => this.#hold('hovering', false), { signal });
    this.addEventListener('focusin', () => this.#hold('focused', true), { signal });
    this.addEventListener(
      'focusout',
      (event) => {
        if (!this.contains(event.relatedTarget)) this.#hold('focused', false);
      },
      { signal },
    );

    // In the editor, the selected slide stays put.
    document.addEventListener('shopify:block:select', (event) => this.#holdForEditor(event, true), { signal });
    document.addEventListener('shopify:block:deselect', (event) => this.#holdForEditor(event, false), { signal });

    if (this.querySelector('[slide-video]')) {
      this.#observer = new IntersectionObserver(([entry]) => {
        this.#visible = entry.isIntersecting;
        this.#syncVideos();
      });
      this.#observer.observe(this);
    }
    this.#setPaused(prefersReducedMotion());
  }

  onChange(index) {
    this.items.forEach((slide, i) => {
      const active = i === index;
      if (active) slide.removeAttribute('aria-hidden');
      else slide.setAttribute('aria-hidden', 'true');
      for (const el of slide.querySelectorAll(FOCUSABLE)) {
        if (active) el.removeAttribute('tabindex');
        else el.setAttribute('tabindex', '-1');
      }
    });
    // With no autoplay the button only has a job on a video slide.
    const hasVideo = Boolean(this.activeItem.querySelector('[slide-video]'));
    this.toggle?.toggleAttribute('hidden', !this.interval && !hasVideo);
    this.#syncVideos();
    this.#restart();
  }

  onDestroy() {
    this.#stop();
    this.#observer?.disconnect();
  }

  #hold(kind, value) {
    if (kind === 'hovering') this.#hovering = value;
    else this.#focused = value;
    this.#restart();
  }

  #holdForEditor(event, value) {
    if (this.contains(event.target)) this.#hold('hovering', value);
  }

  #setPaused(paused) {
    this.#paused = paused;
    if (this.toggle) {
      this.toggle.setAttribute('aria-label', this.toggle.getAttribute(paused ? 'label-play' : 'label-pause'));
      this.toggle.querySelector('[icon-pause]')?.toggleAttribute('hidden', paused);
      this.toggle.querySelector('[icon-play]')?.toggleAttribute('hidden', !paused);
    }
    this.#syncVideos();
    this.#restart();
  }

  #restart() {
    this.#stop();
    const running = this.interval && !this.#paused && !this.#hovering && !this.#focused;
    this.track.setAttribute('aria-live', running ? 'off' : 'polite');
    this.toggleAttribute('playing', Boolean(running));
    if (running) {
      this.style.setProperty('--slide-interval', `${this.interval}ms`);
      this.#timer = setInterval(() => this.goTo(this.index + 1), this.interval);
    }
  }

  #stop() {
    clearInterval(this.#timer);
    this.#timer = null;
  }

  /** Plays the active slide's video while it is on screen; every other video is paused. */
  #syncVideos() {
    this.items.forEach((slide, i) => {
      const playing = i === this.index && this.#visible && !this.#paused;
      const video = slide.querySelector('[video-player]') || (playing && this.#createVideo(slide));
      if (!video) return;
      if (!playing) {
        video.pause();
        return;
      }
      video.play().catch((error) => {
        // Autoplay refused (low power mode): show the play button so a tap can start it.
        if (error.name === 'NotAllowedError') this.#setPaused(true);
      });
    });
  }

  /** The video stays in a template until its slide first shows, so hidden slides download nothing. */
  #createVideo(slide) {
    const mobile = window.matchMedia('(width < 750px)').matches && slide.querySelector('[slide-video-mobile]');
    const template = mobile || slide.querySelector('[slide-video]');
    const video = template?.content.querySelector('video')?.cloneNode(true);
    if (!video) return null;
    // The cover image already sits underneath.
    video.removeAttribute('poster');
    video.setAttribute('video-player', '');
    video.muted = true;
    video.addEventListener('playing', () => video.setAttribute('ready', ''), { once: true });
    template.after(video);
    return video;
  }
}

if (!customElements.get('slide-show')) customElements.define('slide-show', SlideShow);
