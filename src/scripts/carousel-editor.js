export function suppressEditorDragClicks(viewport, signal, isActive = () => true) {
  let start;
  let moved = false;
  viewport.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    moved = false;
    if (!isActive()) return;
    start = { id: event.pointerId, x: event.clientX, y: event.clientY };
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
  // Tina handles clicks on the document before Embla can cancel them on the viewport.
  window.addEventListener('click', (event) => {
    if (!moved || event.detail === 0 || !viewport.contains(event.target)) return;
    moved = false;
    event.preventDefault();
    event.stopPropagation();
  }, capture);
}
