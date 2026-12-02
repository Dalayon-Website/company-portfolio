export class BlogPostCarousel extends HTMLElement {
  #events;
  #resize;

  connectedCallback() {
    const track = this.querySelector('.blog-posts__list');
    const controls = this.querySelector('.blog-posts__controls');
    const previous = controls?.querySelector('[data-blog-previous]');
    const next = controls?.querySelector('[data-blog-next]');
    if (!track) return;

    this.#events = new AbortController();
    const { signal } = this.#events;
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const canScroll = getComputedStyle(track).overflowX === 'auto' && max > 2;
      if (canScroll) track.tabIndex = 0;
      else track.removeAttribute('tabindex');
      if (controls && previous && next) {
        const position = Math.abs(track.scrollLeft);
        controls.hidden = !canScroll;
        previous.setAttribute('aria-disabled', String(position < 2));
        next.setAttribute('aria-disabled', String(position >= max - 2));
      }
    };
    const move = (direction) => {
      const card = track.firstElementChild;
      const button = direction < 0 ? previous : next;
      if (!card || button?.getAttribute('aria-disabled') === 'true') return;
      const style = getComputedStyle(track);
      const gap = parseFloat(style.columnGap) || 0;
      const step = (card.getBoundingClientRect().width + gap) * (style.direction === 'rtl' ? -1 : 1);
      const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
      track.scrollBy({ left: direction * step, behavior });
    };
    previous?.addEventListener('click', () => move(-1), { signal });
    next?.addEventListener('click', () => move(1), { signal });
    track.addEventListener('scroll', update, { signal, passive: true });
    this.#resize = new ResizeObserver(update);
    this.#resize.observe(track);
    update();
  }

  disconnectedCallback() {
    this.#events?.abort();
    this.#resize?.disconnect();
  }
}

customElements.define('blog-post-carousel', BlogPostCarousel);
