import { editorPageForPath, getEditorPages, navigateEditorPage } from './editor-pages';

export const inspectorOff = 'data-dalayon-inspector-off';

export function attachPreviewInspector(
  doc: Document,
  isEnabled: () => boolean,
  sidebarOpen: () => boolean,
  hasUnsavedChanges: () => boolean,
  openLinkPreview: (link: HTMLAnchorElement) => void,
) {
  const preview = doc.defaultView;
  if (!preview) return;
  const origin = window.location.origin;
  const recovery = new AbortController();
  let navigation: AbortController | undefined;

  function respectInspector(event: MessageEvent) {
    // Tina can re-enable quick editing after a live preview refresh or sidebar change.
    if (!isEnabled() && event.source === window && event.origin === origin &&
      event.data?.type === 'quickEditEnabled' && event.data.value) {
      event.stopImmediatePropagation();
      preview?.postMessage({ type: 'quickEditEnabled', value: false }, origin);
    }
  }

  async function followPreviewLink(event: MouseEvent) {
    if (event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self') ||
      (link.protocol !== 'http:' && link.protocol !== 'https:')) return;

    const internal = link.origin === origin;
    if (!internal && !link.closest('site-slideshow')) return;
    if (internal && link.pathname === doc.location?.pathname && link.search === doc.location.search && link.hash) return;

    event.preventDefault();
    navigation?.abort();
    if (internal && !link.search && !link.hash) {
      const request = new AbortController();
      navigation = request;
      const pages = await getEditorPages(request.signal);
      if (request.signal.aborted) return;
      const page = editorPageForPath(pages, link.pathname);
      if (page) {
        navigateEditorPage(page, hasUnsavedChanges());
        return;
      }
    }
    openLinkPreview(link);
  }

  preview.addEventListener('message', respectInspector, true);
  doc.addEventListener('click', followPreviewLink);

  const pathname = doc.location?.pathname;
  if (doc.location?.origin === origin && pathname && !pathname.startsWith('/_cms/')) {
    void getEditorPages(recovery.signal).then((pages) => {
      if (recovery.signal.aborted || !window.location.hash.startsWith('#/~')) return;
      const page = editorPageForPath(pages, pathname);
      if (!page) return;
      // Replace the public preview so Back cannot return to a page with no Tina forms.
      preview.location.replace(page.url);
      const hash = '#/~' + page.url;
      if (window.location.hash !== hash) window.location.replace(hash);
    });
  }

  return {
    update() {
      const enabled = isEnabled();
      doc.documentElement.toggleAttribute(inspectorOff, !enabled);
      preview.postMessage({ type: 'quickEditEnabled', value: enabled && sidebarOpen() }, origin);
      doc.dispatchEvent(new Event('dalayon:announcement-selection'));
      doc.dispatchEvent(new Event('dalayon:slideshow-selection'));
    },
    dispose() {
      recovery.abort();
      navigation?.abort();
      preview.removeEventListener('message', respectInspector, true);
      doc.removeEventListener('click', followPreviewLink);
    },
  };
}
