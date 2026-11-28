import EmblaCarousel from 'embla-carousel';

function suppressEditorDragClicks(viewport, signal) {
  let start;
  let moved = false;
  viewport.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    start = { id: event.pointerId, x: event.clientX, y: event.clientY };
    moved = false;
  }, { signal });
  const followPointer = (event) => {
    if (event.pointerId !== start?.id) return;
    const horizontal = Math.abs(event.clientX - start.x);
    const vertical = Math.abs(event.clientY - start.y);
    moved ||= horizontal > 10 && horizontal > vertical;
    if (event.type !== 'pointermove') start = undefined;
  };
  const capture = { capture: true, signal };
  window.addEventListener('pointermove', followPointer, capture);
  window.addEventListener('pointerup', followPointer, capture);
  window.addEventListener('pointercancel', followPointer, capture);
  // Tina's Inspector handles clicks on the document before Embla can cancel them on the viewport.
  window.addEventListener('click', (event) => {
    if (!moved || event.detail === 0 || !viewport.contains(event.target)) return;
    moved = false;
    event.preventDefault();
    event.stopPropagation();
  }, capture);
}

class SiteSlideshow extends HTMLElement {
  #controller;

  connectedCallback() {
    const viewport = this.querySelector('[data-slideshow-viewport]');
    const slides = [...this.querySelectorAll('[data-slideshow-slide]')];
    if (!viewport || slides.length < 2) return;

    this.#controller = new AbortController();
    const { signal } = this.#controller;
    const controls = this.querySelector('[data-slideshow-controls]');
    const previous = controls?.querySelector('[data-slideshow-prev]');
    const next = controls?.querySelector('[data-slideshow-next]');
    const dots = [...(controls?.querySelectorAll('[data-slideshow-go]') ?? [])];
    const counter = controls?.querySelector('[data-slideshow-counter]');
    const rotation = controls?.querySelector('[data-slideshow-rotation]');
    const status = this.querySelector('[data-slideshow-status]');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const delay = Number(this.dataset.delay) || 0;
    const loop = this.dataset.slideshowLoop !== 'off';
    const draggable = this.hasAttribute('data-slideshow-draggable');
    const belowImage = this.classList.contains('slideshow--below');
    const editorSection = this.dataset.slideshowSection;

    const editorSlide = () => {
      const root = document.documentElement;
      if (editorSection === undefined || root.hasAttribute('data-dalayon-inspector-off')) return -1;
      const selection = root.dataset.slideshowSelection;
      return slides.findIndex((slide) => selection === editorSection + '.' + slide.dataset.slideshowSlide);
    };

    const startIndex = editorSlide();
    let pinned = startIndex !== -1;
    let paused = Boolean(this.querySelector(':focus-visible'));
    let hovering = this.matches(':hover') && matchMedia('(any-hover: hover)').matches;
    let dragging = false;
    let timer;
    let activeSlide;
    let activeImage;

    this.setAttribute('data-enhanced', '');
    const embla = EmblaCarousel(viewport, {
      loop,
      startIndex: Math.max(0, startIndex),
      watchDrag: draggable && (() => !pinned),
      watchFocus: false,
      breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } },
    });

    const updateHeight = () => {
      if (!activeSlide) return;
      viewport.style.setProperty('--slideshow-active-height', activeSlide.getBoundingClientRect().height + 'px');
      if (activeImage) controls.style.setProperty('--slideshow-control-height', activeImage.getBoundingClientRect().height + 'px');
      else controls?.style.removeProperty('--slideshow-control-height');
    };
    const resize = new ResizeObserver(updateHeight);

    const syncPlayback = () => {
      clearTimeout(timer);
      const playing = delay > 0 && !paused && !motion.matches && embla.canScrollNext();
      const running = playing && !pinned && !hovering && !dragging && !document.hidden;
      status?.setAttribute('aria-live', running ? 'off' : 'polite');
      if (rotation) {
        rotation.disabled = pinned || motion.matches;
        rotation.textContent = playing ? 'Pause' : 'Play';
        rotation.setAttribute('aria-label', playing ? 'Pause slideshow' : 'Play slideshow');
      }
      if (running) timer = setTimeout(() => embla.scrollNext(), delay);
    };

    const updateSelection = () => {
      const index = embla.selectedScrollSnap();
      slides.forEach((slide, position) => {
        const current = position === index;
        slide.inert = !current;
        if (current) {
          slide.removeAttribute('aria-hidden');
          dots[position]?.setAttribute('aria-current', 'true');
        } else {
          slide.setAttribute('aria-hidden', 'true');
          dots[position]?.removeAttribute('aria-current');
        }
      });
      if (previous) previous.disabled = pinned || !embla.canScrollPrev();
      if (next) next.disabled = pinned || !embla.canScrollNext();
      dots.forEach((dot) => { dot.disabled = pinned; });
      if (counter) counter.textContent = (index + 1) + ' / ' + slides.length;

      activeSlide = slides[index];
      activeImage = controls && belowImage ? activeSlide.querySelector('.slideshow__image') : null;
      resize.disconnect();
      resize.observe(activeSlide, { box: 'border-box' });
      if (activeImage) resize.observe(activeImage, { box: 'border-box' });
      updateHeight();
      syncPlayback();
      if (status) status.textContent = 'Slide ' + (index + 1) + ' of ' + slides.length;
    };

    const loadVisibleImages = () => {
      for (const index of embla.slidesInView()) {
        const image = slides[index].querySelector('img[loading="lazy"]');
        if (image) image.loading = 'eager';
      }
    };
    const releaseDrag = () => {
      dragging = false;
      this.removeAttribute('data-dragging');
    };
    const reinitialize = () => {
      releaseDrag();
      updateSelection();
      loadVisibleImages();
    };
    const selectInEditor = () => {
      const index = editorSlide();
      pinned = index !== -1;
      if (pinned) embla.reInit({ startIndex: index });
      else updateSelection();
    };

    previous?.addEventListener('click', () => embla.scrollPrev(), { signal });
    next?.addEventListener('click', () => embla.scrollNext(), { signal });
    dots.forEach((dot, index) => dot.addEventListener('click', () => embla.scrollTo(index), { signal }));
    rotation?.addEventListener('click', () => {
      const atEnd = !embla.canScrollNext();
      paused = !paused && !atEnd;
      if (atEnd) embla.scrollTo(0, true);
      syncPlayback();
    }, { signal });

    this.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'touch') { hovering = true; syncPlayback(); }
    }, { signal });
    this.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'touch') { hovering = false; syncPlayback(); }
    }, { signal });
    this.addEventListener('focusin', (event) => {
      if (event.target.matches(':focus-visible') && !this.contains(event.relatedTarget)) {
        paused = true;
        syncPlayback();
      }
    }, { signal });
    this.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && delay) {
        paused = true;
        syncPlayback();
      }
      if (pinned || event.altKey || event.ctrlKey || event.metaKey ||
        (event.target !== viewport && !controls?.contains(event.target))) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        paused = true;
        syncPlayback();
        if (event.key === 'ArrowLeft') embla.scrollPrev();
        else embla.scrollNext();
      }
    }, { signal });

    embla.on('select', updateSelection).on('reInit', reinitialize).on('slidesInView', loadVisibleImages);
    embla.on('pointerDown', () => {
      dragging = true;
      this.setAttribute('data-dragging', '');
      syncPlayback();
    }).on('pointerUp', () => {
      releaseDrag();
      syncPlayback();
    });

    viewport.tabIndex = 0;
    viewport.setAttribute('role', 'group');
    viewport.setAttribute('aria-label', 'Slides');
    viewport.setAttribute('aria-description', 'Use the left and right arrow keys to change slides.' +
      (delay ? ' Press Escape to stop automatic rotation.' : ''));
    if (controls) controls.hidden = false;
    if (editorSection !== undefined) {
      document.addEventListener('dalayon:slideshow-selection', selectInEditor, { signal });
      if (draggable) suppressEditorDragClicks(viewport, signal);
    }
    document.addEventListener('visibilitychange', syncPlayback, { signal });
    motion.addEventListener('change', syncPlayback, { signal });
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      resize.disconnect();
      embla.destroy();
      this.removeAttribute('data-enhanced');
      releaseDrag();
      slides.forEach((slide) => {
        slide.inert = false;
        slide.removeAttribute('aria-hidden');
      });
      if (controls) controls.hidden = true;
    }, { once: true });
    updateSelection();
  }

  disconnectedCallback() {
    this.#controller?.abort();
  }
}

customElements.define('site-slideshow', SiteSlideshow);
