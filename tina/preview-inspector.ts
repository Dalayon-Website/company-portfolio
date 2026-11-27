export const inspectorOff = 'data-dalayon-inspector-off';

export function attachPreviewInspector(doc: Document, isEnabled: () => boolean, sidebarOpen: () => boolean) {
  const preview = doc.defaultView;
  if (!preview) return;
  const origin = window.location.origin;

  function respectInspector(event: MessageEvent) {
    // Tina can re-enable quick editing after a live preview refresh or sidebar change.
    if (!isEnabled() && event.source === window && event.origin === origin &&
      event.data?.type === 'quickEditEnabled' && event.data.value) {
      event.stopImmediatePropagation();
      preview?.postMessage({ type: 'quickEditEnabled', value: false }, origin);
    }
  }

  preview.addEventListener('message', respectInspector, true);

  return {
    update() {
      const enabled = isEnabled();
      doc.documentElement.toggleAttribute(inspectorOff, !enabled);
      preview.postMessage({ type: 'quickEditEnabled', value: enabled && sidebarOpen() }, origin);
      doc.dispatchEvent(new Event('dalayon:announcement-selection'));
      doc.dispatchEvent(new Event('dalayon:slideshow-selection'));
    },
    dispose() {
      preview.removeEventListener('message', respectInspector, true);
    },
  };
}
