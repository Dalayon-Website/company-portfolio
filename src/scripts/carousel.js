import EmblaCarousel from 'embla-carousel';
import { suppressEditorDragClicks } from './carousel-editor.js';

const desktop = '(min-width: 40rem)';
const reducedMotion = '(prefers-reduced-motion: reduce)';

class SiteCarousel extends HTMLElement {
  #controller;

  connectedCallback() {
    const viewport = this.querySelector('[data-carousel-viewport]');
    const track = viewport?.querySelector('[data-carousel-track]');
    if (!track || track.children.length < 2) return;

    const controls = this.querySelector('[data-carousel-controls]');
    const previous = controls?.querySelector('[data-carousel-previous]');
    const next = controls?.querySelector('[data-carousel-next]');
    const mobileOnly = this.hasAttribute('data-mobile-carousel');
    const desktopScreen = matchMedia(desktop);
    const motion = matchMedia(reducedMotion);
    const rtl = getComputedStyle(viewport).direction === 'rtl';
    this.#controller = new AbortController();
    const { signal } = this.#controller;
    const embla = EmblaCarousel(viewport, {
      align: 'start',
      container: track,
      direction: rtl ? 'rtl' : 'ltr',
      breakpoints: {
        [reducedMotion]: { duration: 0 },
        ...(mobileOnly ? { [desktop]: { active: false } } : {}),
      },
    });

    const update = () => {
      const active = !mobileOnly || !desktopScreen.matches;
      const canGoBack = active && embla.canScrollPrev();
      const canGoForward = active && embla.canScrollNext();
      const scrollable = canGoBack || canGoForward;
      this.toggleAttribute('data-embla-active', scrollable);
      if (scrollable) viewport.tabIndex = 0;
      else viewport.removeAttribute('tabindex');
      if (controls) controls.hidden = !scrollable;
      previous?.setAttribute('aria-disabled', String(!canGoBack));
      next?.setAttribute('aria-disabled', String(!canGoForward));
    };
    const goBack = () => { if (embla.canScrollPrev()) embla.scrollPrev(motion.matches); };
    const goForward = () => { if (embla.canScrollNext()) embla.scrollNext(motion.matches); };

    previous?.addEventListener('click', goBack, { signal });
    next?.addEventListener('click', goForward, { signal });
    viewport.addEventListener('keydown', (event) => {
      if (event.target !== viewport || !this.hasAttribute('data-embla-active') || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      if ((event.key === 'ArrowLeft') !== rtl) goBack();
      else goForward();
    }, { signal });

    if (document.documentElement.hasAttribute('data-editor-preview')) {
      suppressEditorDragClicks(viewport, signal, () => this.hasAttribute('data-embla-active'));
    }
    embla.on('select', update).on('reInit', update);
    signal.addEventListener('abort', () => {
      embla.destroy();
      this.removeAttribute('data-embla-active');
      viewport.removeAttribute('tabindex');
      if (controls) controls.hidden = true;
    }, { once: true });
    update();
  }

  disconnectedCallback() {
    this.#controller?.abort();
  }
}

customElements.define('blog-post-carousel', SiteCarousel);
customElements.define('gallery-carousel', class extends SiteCarousel {});
