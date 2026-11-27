class AnnouncementBar extends HTMLElement {
  #controller;
  #timer;

  connectedCallback() {
    const messages = this.querySelector('.site-announcement__messages');
    const slides = [...this.querySelectorAll('.site-announcement__message')];
    const previous = this.querySelector('[data-announcement-previous]');
    const next = this.querySelector('[data-announcement-next]');
    const hasArrows = !!previous && !!next;
    const delay = Number(this.dataset.rotationDelay) || 0;
    if (!messages || slides.length < 2 || (!hasArrows && !delay)) return;

    this.#controller = new AbortController();
    const { signal } = this.#controller;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const section = this.dataset.announcementSection;
    let index = 0;
    let pinned = false;
    let stopped = false;
    let pointerReading = messages.matches(':hover');
    const isReading = (target) => target === this || (target instanceof Node && messages.contains(target));
    let focusReading = isReading(document.activeElement);

    const canRotate = () => delay > 0 && !motion.matches && !stopped;
    const select = (offset) => {
      index = (index + offset + slides.length) % slides.length;
      const enhanced = hasArrows || canRotate();
      this.toggleAttribute('data-enhanced', enhanced);
      slides.forEach((slide, slideIndex) => { slide.hidden = enhanced && slideIndex !== index; });
    };
    const sync = () => {
      clearTimeout(this.#timer);
      const running = canRotate() && !pinned && !pointerReading && !focusReading && !document.hidden;
      messages.setAttribute('aria-live', running ? 'off' : 'polite');
      if (running) this.#timer = setTimeout(() => { select(1); sync(); }, delay);
    };
    const move = (offset) => {
      select(offset);
      sync();
    };

    const syncSelection = () => {
      const root = document.documentElement;
      const selection = root.hasAttribute('data-dalayon-inspector-off') ? undefined : root.dataset.announcementSelection;
      const selected = slides.findIndex((slide) => selection === section + '.' + slide.dataset.announcementMessage);
      pinned = selected >= 0;
      if (pinned) select(selected - index);
      sync();
    };

    previous?.addEventListener('click', () => move(-1), { signal });
    next?.addEventListener('click', () => move(1), { signal });
    messages.addEventListener('pointerenter', () => { pointerReading = true; sync(); }, { signal });
    messages.addEventListener('pointerleave', () => { pointerReading = false; sync(); }, { signal });
    this.addEventListener('focusin', (event) => { focusReading = isReading(event.target); sync(); }, { signal });
    this.addEventListener('focusout', (event) => { focusReading = isReading(event.relatedTarget); sync(); }, { signal });
    motion.addEventListener('change', () => move(0), { signal });
    document.addEventListener('visibilitychange', sync, { signal });
    if (section !== undefined) document.addEventListener('dalayon:announcement-selection', syncSelection, { signal });
    if (delay) {
      this.tabIndex = 0;
      this.setAttribute('role', 'group');
      this.setAttribute('aria-label', 'Announcements');
      this.setAttribute('aria-description', 'Press Escape to stop automatic rotation');
      this.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !canRotate()) return;
        stopped = true;
        move(0);
      }, { signal });
    }

    select(0);
    if (previous) previous.hidden = false;
    if (next) next.hidden = false;
    if (section === undefined) sync();
    else syncSelection();
  }

  disconnectedCallback() {
    this.#controller?.abort();
    clearTimeout(this.#timer);
  }
}

customElements.define('announcement-bar', AnnouncementBar);
