class SiteSlideshow extends HTMLElement {
  #controller;
  #timer;

  connectedCallback() {
    const track = this.querySelector('.slideshow__slides');
    const slides = [...this.querySelectorAll('[data-slideshow-slide]')];
    const controls = this.querySelector('[data-slideshow-controls]');
    if (!track || slides.length < 2) return;

    this.#controller = new AbortController();
    const { signal } = this.#controller;
    const previous = controls?.querySelector('[data-slideshow-prev]');
    const next = controls?.querySelector('[data-slideshow-next]');
    const dots = [...(controls?.querySelectorAll('[data-slideshow-go]') ?? [])];
    const buttons = controls?.querySelectorAll('button') ?? [];
    const delay = Number(this.dataset.delay) || 0;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');

    // When copy is below the image, keep the navigation aligned to the media.
    const mediaSize = controls && this.classList.contains('slideshow--below')
      ? new ResizeObserver(([{ contentRect }]) => {
        controls.style.setProperty('--slideshow-control-height', contentRect.height + 'px');
      })
      : null;
    if (mediaSize) signal.addEventListener('abort', () => mediaSize.disconnect(), { once: true });

    let index = 0;
    let pinned = false;
    let stopped = false;
    let keyboardFocus = Boolean(this.querySelector(':focus-visible'));
    let hovering = this.matches(':hover') && matchMedia('(any-hover: hover)').matches;
    let drag;

    const wrap = nextIndex => (nextIndex + slides.length) % slides.length;
    const show = (nextIndex, direction = 0, animate = true) => {
      const oldIndex = index;
      index = wrap(nextIndex);
      track.toggleAttribute('data-skip-entry', !animate);
      track.style.setProperty('--slide-enter-offset', (direction * 2) + 'rem');
      if (oldIndex !== index) {
        slides[oldIndex].hidden = true;
        dots[oldIndex]?.removeAttribute('aria-current');
      }
      slides[index].hidden = false;
      dots[index]?.setAttribute('aria-current', 'true');
      if (mediaSize) {
        mediaSize.disconnect();
        const image = slides[index].querySelector('.slideshow__image');
        if (image) mediaSize.observe(image);
        else controls.style.removeProperty('--slideshow-control-height');
      }
    };
    const sync = () => {
      clearTimeout(this.#timer);
      const running = delay > 0 && !motion.matches && !stopped && !keyboardFocus &&
        !pinned && !hovering && !drag && !document.hidden;
      track.setAttribute('aria-live', running ? 'off' : 'polite');
      if (running) this.#timer = setTimeout(() => { show(index + 1, 1); sync(); }, delay);
    };
    const go = (nextIndex, direction) => {
      if (pinned) return;
      clearDrag();
      show(nextIndex, direction);
      sync();
    };
    const selectInEditor = () => {
      const section = this.dataset.slideshowSection;
      const root = document.documentElement;
      const selection = root.hasAttribute('data-dalayon-inspector-off') ? undefined : root.dataset.slideshowSelection;
      const selected = slides.findIndex((slide) => selection === section + '.' + slide.dataset.slideshowSlide);
      pinned = selected !== -1;
      if (pinned) {
        clearDrag();
        show(selected);
      }
      for (const button of buttons) button.disabled = pinned;
      sync();
    };

    previous?.addEventListener('click', () => go(index - 1, -1), { signal });
    next?.addEventListener('click', () => go(index + 1, 1), { signal });
    dots.forEach((dot, i) => dot.addEventListener('click', () => go(i, Math.sign(i - index)), { signal }));
    this.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'touch') { hovering = true; sync(); }
    }, { signal });
    this.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'touch') { hovering = false; sync(); }
    }, { signal });
    this.addEventListener('focusin', (event) => {
      keyboardFocus = event.target.matches(':focus-visible');
      sync();
    }, { signal });
    this.addEventListener('focusout', (event) => {
      if (!this.contains(event.relatedTarget)) {
        keyboardFocus = false;
        sync();
      }
    }, { signal });
    this.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && delay) {
        stopped = true;
        sync();
      }
      if (pinned || event.altKey || event.ctrlKey || event.metaKey ||
        (event.target !== track && !controls?.contains(event.target))) return;
      const direction = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
      if (!direction) return;
      event.preventDefault();
      go(index + direction, direction);
    }, { signal });

    const hideNeighbor = (gesture) => {
      if (!gesture.neighbor) return;
      gesture.neighbor.removeAttribute('data-drag-neighbor');
      gesture.neighbor.inert = false;
    };
    const clearDrag = () => {
      if (!drag) return;
      const gesture = drag;
      drag = undefined;
      gesture.animation?.cancel();
      hideNeighbor(gesture);
      if (gesture.moving) track.setAttribute('data-skip-entry', '');
      track.removeAttribute('data-dragging');
      track.style.removeProperty('--slide-drag-offset');
    };
    const revealNeighbor = (x) => {
      const direction = x < 0 ? 1 : -1;
      if (drag.direction !== direction) {
        hideNeighbor(drag);
        drag.direction = direction;
        drag.neighbor = slides[wrap(index + direction)];
        drag.neighbor.inert = true;
        drag.neighbor.setAttribute('data-drag-neighbor', direction > 0 ? 'next' : 'previous');
        const image = drag.neighbor.querySelector('img[loading="lazy"]');
        if (image) image.loading = 'eager';
      }
      drag.offset = Math.max(-100, Math.min(100, x / drag.width * 100));
      track.style.setProperty('--slide-drag-offset', drag.offset + '%');
    };
    const settleDrag = (swipe) => {
      const gesture = drag;
      gesture.id = undefined;
      const finish = () => {
        if (drag !== gesture) return;
        clearDrag();
        if (swipe && !pinned) show(index + gesture.direction, gesture.direction, false);
        sync();
      };
      if (!gesture.moving || motion.matches) {
        finish();
        return;
      }
      const end = swipe ? -100 * gesture.direction : 0;
      gesture.animation = track.animate(
        { translate: [gesture.offset + '% 0', end + '% 0'] },
        { duration: 180, easing: 'ease-out', fill: 'forwards' },
      );
      gesture.animation.onfinish = finish;
    };
    // A drag must not click the banner or select it in Tina's Inspector.
    const cancelDraggedClick = (event) => {
      if (event.detail > 0 && track.contains(event.target)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    track.addEventListener('dragstart', (event) => event.preventDefault(), { signal });
    track.addEventListener('pointerdown', (event) => {
      if (pinned || !event.isPrimary || event.button !== 0) return;
      clearDrag();
      window.removeEventListener('click', cancelDraggedClick, true);
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, width: track.clientWidth, moving: false };
      sync();
    }, { signal });
    track.addEventListener('pointermove', (event) => {
      if (drag?.id !== event.pointerId) return;
      const x = event.clientX - drag.x;
      const y = event.clientY - drag.y;
      if (!drag.moving && (Math.abs(x) < 8 || Math.abs(x) <= Math.abs(y) * 1.5)) return;
      if (!drag.moving) {
        drag.moving = true;
        track.setPointerCapture(event.pointerId);
        track.setAttribute('data-dragging', '');
        const selection = document.getSelection();
        if (track.contains(selection?.anchorNode)) selection.removeAllRanges();
      }
      revealNeighbor(x);
    }, { signal });
    track.addEventListener('pointerup', (event) => {
      if (drag?.id !== event.pointerId) return;
      const x = event.clientX - drag.x;
      const y = event.clientY - drag.y;
      const swipe = Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.5;
      if (drag.moving || swipe) {
        window.addEventListener('click', cancelDraggedClick, { capture: true, once: true, signal });
        revealNeighbor(x);
      }
      settleDrag(swipe && !pinned);
    }, { signal });
    const cancelDrag = (event) => {
      if (drag?.id !== event.pointerId) return;
      clearDrag();
      sync();
    };
    track.addEventListener('pointercancel', cancelDrag, { signal });
    track.addEventListener('lostpointercapture', (event) => {
      // Touch starts with capture on the original target before it transfers to the track.
      if (event.target === track) cancelDrag(event);
    }, { signal });
    track.addEventListener('pointerleave', (event) => {
      if (!drag?.moving) cancelDrag(event);
    }, { signal });
    signal.addEventListener('abort', clearDrag, { once: true });
    motion.addEventListener('change', sync, { signal });
    document.addEventListener('visibilitychange', sync, { signal });
    if (controls) controls.hidden = false;
    track.tabIndex = 0;
    track.setAttribute('role', 'group');
    track.setAttribute('aria-label', 'Slides');
    track.setAttribute('aria-description', 'Use the left and right arrow keys to change slides.' +
      (delay ? ' Press Escape to stop automatic rotation.' : ''));
    this.setAttribute('data-enhanced', '');
    slides.slice(1).forEach((slide) => { slide.hidden = true; });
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
