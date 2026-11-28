import { useEffect, useState } from 'react';
import type { EditorPage } from '../src/lib/editor-pages';
import { internalLinkPath } from '../src/lib/site-links';

export async function getEditorPages(signal: AbortSignal): Promise<EditorPage[] | undefined> {
  try {
    const response = await fetch('/_cms/page-options', { signal });
    if (response.ok) return await response.json();
  } catch {
    // The preview can still display the destination when page options are unavailable.
  }
}

export function editorPageForPath(pages: EditorPage[] | undefined, pathname: string) {
  const path = internalLinkPath(pathname);
  return path ? pages?.find(({ publishedUrl }) => publishedUrl === path) : undefined;
}

export function editorTemplateUrl(hash: string) {
  const path = hash.match(/^#\/~(\/_cms\/[^?#]+)(?:[?#]|$)/)?.[1].replace(/\/$/, '');
  if (path === '/_cms/work') return '/_cms/pages/work';
  if (path && /^\/_cms\/(?:pages|work|blog)\/.+/.test(path)) return path;
  // The global Header and Footer routes show the homepage in the preview.
  return '/_cms/home';
}

export function navigateEditorPage(page: Pick<EditorPage, 'url'>, hasUnsavedChanges: boolean, { reloadCurrent = false } = {}) {
  const hash = '#/~' + page.url;
  if (window.location.hash === hash) {
    const frame = document.querySelector<HTMLIFrameElement>('#tina-iframe');
    if (reloadCurrent && frame) frame.src = page.url;
    return;
  }
  if (hasUnsavedChanges && !window.confirm('Leave this preview and discard unsaved changes?')) return;
  window.location.hash = hash;
}

export function useEditorPages() {
  const [pages, setPages] = useState<EditorPage[]>();

  useEffect(() => {
    const abort = new AbortController();
    void getEditorPages(abort.signal).then((result) => {
      if (!abort.signal.aborted) setPages(result);
    });
    return () => abort.abort();
  }, []);

  return pages;
}
