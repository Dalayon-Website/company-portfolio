import { inspectorOff } from './preview-inspector';

function createPreviewLabel(doc: Document, kind: 'selection' | 'hover', rules: string) {
  const view = doc.defaultView;
  if (!view || !doc.body) return;

  const style = doc.createElement('style');
  style.textContent = `
    ${rules}
    [data-dalayon-${kind}-label] {
      position: fixed;
      z-index: ${kind === 'selection' ? 1000 : 999};
      max-inline-size: min(18rem, calc(100vw - 8px));
      box-sizing: border-box;
      overflow: hidden;
      padding: 2px 7px;
      border-radius: 3px 3px 0 0;
      background: #245ec5;
      color: #fff;
      font: 600 12px/1.4 system-ui, sans-serif;
      white-space: nowrap;
      text-overflow: ellipsis;
      pointer-events: none;
    }
    :root[${inspectorOff}] [data-dalayon-${kind}-label] { display: none; }
  `;
  doc.head.append(style);

  const label = doc.createElement('span');
  label.setAttribute(`data-dalayon-${kind}-label`, '');
  label.setAttribute('aria-hidden', 'true');
  label.hidden = true;
  doc.body.append(label);

  return {
    label,
    place(target: Element | null) {
      const { clientWidth, clientHeight } = doc.documentElement;
      const box = target?.getBoundingClientRect();
      label.hidden = !target || !box || !box.width || !box.height ||
        box.bottom <= 0 || box.top >= clientHeight || box.right <= 0 || box.left >= clientWidth ||
        view.getComputedStyle(target).visibility === 'hidden';
      if (label.hidden || !box) return;

      const width = label.offsetWidth;
      const height = label.offsetHeight;
      let left = Math.max(0, Math.min(box.left, clientWidth - width));
      let top = Math.max(0, box.top >= height ? box.top - height + 1 : box.top + 1);
      const selected = kind === 'hover' ? doc.querySelector('[data-dalayon-selection-label]:not([hidden])')?.getBoundingClientRect() : undefined;
      if (selected && left < selected.right && left + width > selected.left && top < selected.bottom && top + height > selected.top) {
        if (selected.right + width + 4 <= clientWidth) left = selected.right + 4;
        else top = Math.min(selected.bottom + 2, clientHeight - height);
      }
      label.style.left = left + 'px';
      label.style.top = top + 'px';
    },
    dispose() {
      label.remove();
      style.remove();
    },
  };
}

export function attachPreviewSelection(doc: Document, selector: string, text: string) {
  const view = doc.defaultView;
  if (!view || !doc.body) return;
  const badge = createPreviewLabel(doc, 'selection', `
    :root:not([${inspectorOff}]) ${selector} {
      outline: 2px solid #245ec5;
      outline-offset: -2px;
      box-shadow: inset 0 0 0 4px rgb(36 94 197 / 16%);
    }
  `);
  if (!badge) return;
  badge.label.dataset.dalayonSelectionTarget = selector;
  badge.label.textContent = text;

  let frame: number | undefined;
  let previous: Element | null = null;
  const place = () => {
    frame = undefined;
    const target = Array.from(doc.querySelectorAll(selector)).find((element) =>
      element.getClientRects().length > 0 && view.getComputedStyle(element).visibility === 'visible') ?? null;
    if (target !== previous) {
      if (previous) resize.unobserve(previous);
      if (target) resize.observe(target);
      previous = target;
    }

    badge.place(target);
  };
  const schedule = () => { if (frame === undefined) frame = view.requestAnimationFrame(place); };
  const resize = new ResizeObserver(schedule);
  const mutations = new MutationObserver(schedule);
  resize.observe(doc.body);
  mutations.observe(doc.body, { childList: true, subtree: true });
  view.addEventListener('scroll', schedule, true);
  view.addEventListener('resize', schedule);
  schedule();

  return {
    setLabel(text: string) {
      badge.label.textContent = text;
      schedule();
    },
    dispose() {
      resize.disconnect();
      mutations.disconnect();
      view.removeEventListener('scroll', schedule, true);
      view.removeEventListener('resize', schedule);
      if (frame !== undefined) view.cancelAnimationFrame(frame);
      badge.dispose();
    },
  };
}

export function attachPreviewHover(doc: Document, resolve: (element: Element) => { target: Element; name: string } | undefined) {
  const view = doc.defaultView;
  if (!view || !doc.body) return;
  const badge = createPreviewLabel(doc, 'hover', `
    :root:not([${inspectorOff}]) [data-dalayon-hover-target] {
      outline: 1px solid #245ec5;
      outline-offset: -1px;
    }
  `);
  if (!badge) return;

  let hovered: Element | null = null;
  let pointer: { x: number; y: number } | undefined;
  let frame: number | undefined;
  const place = () => {
    frame = undefined;
    const element = pointer && doc.elementFromPoint(pointer.x, pointer.y);
    const region = element ? resolve(element) : undefined;
    const selected = doc.querySelector<HTMLElement>('[data-dalayon-selection-label]')?.dataset.dalayonSelectionTarget;
    const target = region && !(selected && region.target.matches(selected)) ? region.target : null;
    if (hovered !== target) {
      hovered?.removeAttribute('data-dalayon-hover-target');
      target?.setAttribute('data-dalayon-hover-target', '');
      hovered = target;
    }
    if (target && region && badge.label.textContent !== region.name) badge.label.textContent = region.name;
    badge.place(target);
  };
  const schedule = () => { if (frame === undefined) frame = view.requestAnimationFrame(place); };
  const move = (event: PointerEvent) => {
    pointer = event.pointerType === 'touch' ? undefined : { x: event.clientX, y: event.clientY };
    schedule();
  };
  const clear = () => {
    pointer = undefined;
    schedule();
  };
  const leave = (event: PointerEvent) => { if (!event.relatedTarget) clear(); };
  const refresh = () => { if (pointer) schedule(); };
  const mutations = new MutationObserver(refresh);
  mutations.observe(doc.body, { childList: true, subtree: true });
  doc.addEventListener('pointermove', move);
  doc.addEventListener('pointerout', leave);
  doc.addEventListener('pointercancel', clear);
  view.addEventListener('scroll', refresh, true);
  view.addEventListener('resize', refresh);
  view.addEventListener('blur', clear);

  return () => {
    mutations.disconnect();
    doc.removeEventListener('pointermove', move);
    doc.removeEventListener('pointerout', leave);
    doc.removeEventListener('pointercancel', clear);
    view.removeEventListener('scroll', refresh, true);
    view.removeEventListener('resize', refresh);
    view.removeEventListener('blur', clear);
    if (frame !== undefined) view.cancelAnimationFrame(frame);
    hovered?.removeAttribute('data-dalayon-hover-target');
    badge.dispose();
  };
}
