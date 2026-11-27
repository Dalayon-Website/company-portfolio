class SiteSlideshow extends HTMLElement {
  #controller;
  #timer;

  connectedCallback() {
    const track = this.querySelector('.slideshow__slides');
    const slides = [...this.querySelectorAll('[data-slideshow-slide]')];
    const controls = this.querySelector('[data-slideshow-controls]');
    if (!track || slides.length < 2 || !controls) return;

    this.#controller = new AbortController();
    const { signal } = this.#controller;
    const previous = controls.querySelector('[data-slideshow-prev]');
    const next = controls.querySelector('[data-slideshow-next]');
    const rotation = controls.querySelector('[data-slideshow-rotation]');
    const dots = [...controls.querySelectorAll('[data-slideshow-go]')];
    const delay = Number(this.dataset.delay) || 0;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let index = 0;
    let pinned = false;
    let paused = this.contains(document.activeElement);
    let hovering = this.matches(':hover');
    let pauseAtPointerDown;
    let touchStart;

    const show = (nextIndex) => {
      index = (nextIndex + slides.length) % slides.length;
      slides.forEach((slide, i) => { slide.hidden = i !== index; });
      dots.forEach((dot, i) => {
        if (i === index) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
    };
    const sync = () => {
      clearTimeout(this.#timer);
      const running = delay > 0 && !motion.matches && !paused && !pinned && !hovering && !document.hidden;
      track.setAttribute('aria-live', running ? 'off' : 'polite');
      if (rotation) {
        const action = paused ? 'Play' : 'Pause';
        rotation.hidden = motion.matches;
        rotation.textContent = action;
        rotation.setAttribute('aria-label', action + ' slideshow');
      }
      if (running) this.#timer = setTimeout(() => { show(index + 1); sync(); }, delay);
    };
    const go = (nextIndex) => {
      if (pinned) return;
      show(nextIndex);
      sync();
    };
    const selectInEditor = () => {
      const section = this.dataset.slideshowSection;
      const root = document.documentElement;
      const selection = root.hasAttribute('data-dalayon-inspector-off') ? undefined : root.dataset.slideshowSelection;
      const selected = slides.findIndex((slide) => selection === section + '.' + slide.dataset.slideshowSlide);
      pinned = selected !== -1;
      if (pinned) show(selected);
      for (const button of controls.querySelectorAll('button')) button.disabled = pinned;
      sync();
    };

    previous?.addEventListener('click', () => go(index - 1), { signal });
    next?.addEventListener('click', () => go(index + 1), { signal });
    dots.forEach((dot, i) => dot.addEventListener('click', () => go(i), { signal }));
    // Pointer focus can pause autoplay before the rotation button receives its click.
    rotation?.addEventListener('pointerdown', () => { pauseAtPointerDown = paused; }, { signal });
    rotation?.addEventListener('click', (event) => {
      paused = !(event.detail > 0 ? pauseAtPointerDown ?? paused : paused);
      pauseAtPointerDown = undefined;
      sync();
    }, { signal });
    this.addEventListener('pointerenter', (event) => { if (event.pointerType !== 'touch') { hovering = true; sync(); } }, { signal });
    this.addEventListener('pointerleave', () => { hovering = false; sync(); }, { signal });
    this.addEventListener('focusin', (event) => {
      if (!this.contains(event.relatedTarget)) {
        paused = true;
        sync();
      }
    }, { signal });
    track.addEventListener('touchstart', (event) => {
      touchStart = event.touches.length === 1 && !event.target.closest('a') ? event.touches[0] : undefined;
    }, { passive: true, signal });
    track.addEventListener('touchend', (event) => {
      if (!touchStart) return;
      const end = event.changedTouches[0];
      const x = end.clientX - touchStart.clientX;
      const y = end.clientY - touchStart.clientY;
      touchStart = undefined;
      if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.5) go(index + (x < 0 ? 1 : -1));
    }, { passive: true, signal });
    motion.addEventListener('change', sync, { signal });
    document.addEventListener('visibilitychange', sync, { signal });
    controls.hidden = false;
    this.setAttribute('data-enhanced', '');
    show(0);
    if (this.hasAttribute('data-slideshow-section')) {
      document.addEventListener('dalayon:slideshow-selection', selectInEditor, { signal });
      selectInEditor();
    } else sync();
  }

  disconnectedCallback() {
    this.#controller?.abort();
    clearTimeout(this.#timer);
  }
}

customElements.define('site-slideshow', SiteSlideshow);
