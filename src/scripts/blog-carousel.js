export class BlogPostCarousel extends HTMLElement {
  #events;
  #resize;

  connectedCallback() {
    const track = this.querySelector('.blog-posts__list');
    const controls = this.querySelector('.blog-posts__controls');
    const previous = controls?.querySelector('[data-blog-previous]');
    const next = controls?.querySelector('[data-blog-next]');
    if (!track || !controls || !previous || !next) return;

    this.#events = new AbortController();
    const { signal } = this.#events;
    const update = () => {
      previous.setAttribute('aria-disabled', String(track.scrollLeft < 2));
      next.setAttribute('aria-disabled', String(track.scrollLeft + track.clientWidth >= track.scrollWidth - 2));
    };
    const move = (direction) => {
      const card = track.firstElementChild;
      if (!card) return;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
      track.scrollBy({ left: direction * (card.getBoundingClientRect().width + gap), behavior });
    };
    previous.addEventListener('click', () => move(-1), { signal });
    next.addEventListener('click', () => move(1), { signal });
    track.addEventListener('scroll', update, { signal, passive: true });
    this.#resize = new ResizeObserver(update);
    this.#resize.observe(track);
    controls.hidden = false;
    update();
  }

  disconnectedCallback() {
    this.#events?.abort();
    this.#resize?.disconnect();
  }
}

customElements.define('blog-post-carousel', BlogPostCarousel);
