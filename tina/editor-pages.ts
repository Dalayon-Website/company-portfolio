import { useEffect, useState } from 'react';
import type { EditorArticleCategories } from '../src/lib/article-categories';
import type { EditorPage } from '../src/lib/editor-pages';
import { internalLinkPath } from '../src/lib/site-links';

async function getEditorData<T>(url: string, signal: AbortSignal): Promise<T | undefined> {
  try {
    const response = await fetch(url, { signal });
    if (response.ok) return await response.json();
  } catch {
    // The preview can still display the destination when page options are unavailable.
  }
}

export const getEditorPages = (signal: AbortSignal) => getEditorData<EditorPage[]>('/_cms/page-options', signal);
const getEditorArticleCategories = (signal: AbortSignal) => getEditorData<EditorArticleCategories>('/_cms/page-options?view=article-categories', signal);

export function editorPageForPath(pages: EditorPage[] | undefined, pathname: string) {
  const path = internalLinkPath(pathname);
  return path ? pages?.find(({ publishedUrl, url }) => publishedUrl === path ||
    (path.startsWith('/_cms/') && internalLinkPath(url) === path)) : undefined;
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

function useEditorData<T>(load: (signal: AbortSignal) => Promise<T | undefined>) {
  const [data, setData] = useState<T>();

  useEffect(() => {
    let request: AbortController | undefined;
    const refresh = () => {
      request?.abort();
      const next = new AbortController();
      request = next;
      void load(next.signal).then((result) => {
        if (!next.signal.aborted && result) setData(result);
      });
    };
    const onContentUpdate = (event: MessageEvent) => {
      const frame = document.querySelector<HTMLIFrameElement>('#tina-iframe');
      if (event.origin === window.location.origin && event.source === frame?.contentWindow &&
        event.data?.type === 'dalayon:content-updated') refresh();
    };
    refresh();
    window.addEventListener('message', onContentUpdate);
    return () => {
      request?.abort();
      window.removeEventListener('message', onContentUpdate);
    };
  }, [load]);

  return data;
}

export const useEditorPages = () => useEditorData(getEditorPages);
export const useEditorArticleCategories = () => useEditorData(getEditorArticleCategories);
