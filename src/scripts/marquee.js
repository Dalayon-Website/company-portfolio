const pixelsPerSecond = { slow: 38, standard: 65, fast: 95 };

function visualCopy(element) {
  const copy = element.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  copy.setAttribute('data-marquee-copy', '');
  for (const target of copy.querySelectorAll('[data-tina-field], [data-dalayon-editor-target]')) {
    target.removeAttribute('data-tina-field');
    target.removeAttribute('data-dalayon-editor-target');
  }
  for (const link of copy.querySelectorAll('a')) link.tabIndex = -1;
  if (document.documentElement.hasAttribute('data-editor-preview')) copy.inert = true;
  return copy;
}

export class SiteMarquee extends HTMLElement {
  #resize;
  #motion;
  #frame;

  connectedCallback() {
    const viewport = this.querySelector('.marquee-strip__window');
    const track = viewport?.firstElementChild;
    const sequence = track?.firstElementChild;
    const items = sequence?.firstElementChild;
    if (!items) return;

    const clearCopies = () => {
      for (const copy of this.querySelectorAll('[data-marquee-copy]')) copy.remove();
    };
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      this.#frame = undefined;
      if (motion.matches || viewport.clientWidth === 0) {
        this.removeAttribute('data-enhanced');
        clearCopies();
        return;
      }

      this.setAttribute('data-enhanced', '');
      const itemWidth = items.getBoundingClientRect().width;
      if (!itemWidth) {
        this.removeAttribute('data-enhanced');
        clearCopies();
        return;
      }

      const groups = Math.max(1, Math.min(64, Math.ceil(viewport.clientWidth / itemWidth)));
      if (groups !== sequence.childElementCount || track.childElementCount !== 2) {
        clearCopies();
        for (let group = 1; group < groups; group++) sequence.append(visualCopy(items));
        // The second sequence replaces the first seamlessly at the end of each cycle.
        track.append(visualCopy(sequence));
      }

      const speed = Object.hasOwn(pixelsPerSecond, this.dataset.speed)
        ? pixelsPerSecond[this.dataset.speed] : pixelsPerSecond.standard;
      const duration = Math.max(1, sequence.getBoundingClientRect().width / speed);
      this.style.setProperty('--marquee-duration', duration + 's');
    };
    const schedule = () => {
      if (this.#frame === undefined) this.#frame = requestAnimationFrame(update);
    };

    this.#resize = new ResizeObserver(schedule);
    this.#resize.observe(viewport);
    this.#resize.observe(items);
    motion.addEventListener('change', schedule);
    this.#motion = () => motion.removeEventListener('change', schedule);
    schedule();
  }

  disconnectedCallback() {
    this.#resize?.disconnect();
    this.#motion?.();
    if (this.#frame !== undefined) cancelAnimationFrame(this.#frame);
    this.#frame = undefined;
  }
}

customElements.define('site-marquee', SiteMarquee);
