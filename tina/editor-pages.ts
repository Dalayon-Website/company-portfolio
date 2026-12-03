import { useSyncExternalStore } from 'react';
import type { EditorArticleCategories } from '../src/lib/article-categories';
import type { EditorialCollection, EditorPage } from '../src/lib/editor-pages';
import { internalLinkPath } from '../src/lib/site-links';
import { requestEditorNavigation } from './editor-navigation';
import { holdEditorOutline } from './outline-transition';

async function getEditorData<T>(url: string, signal: AbortSignal): Promise<T | undefined> {
  try {
    const response = await fetch(url, { signal });
    if (response.ok) return await response.json();
  } catch {
    // The preview can still display the destination when page options are unavailable.
  }
}

export const getEditorPages = (signal: AbortSignal, collection?: EditorialCollection) =>
  getEditorData<EditorPage[]>('/_cms/page-options' + (collection ? '?collection=' + collection : ''), signal);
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

export function navigateEditorPage(page: Pick<EditorPage, 'url'>, { reloadCurrent = false } = {}) {
  const hash = '#/~' + page.url;
  const frame = document.querySelector<HTMLIFrameElement>('#tina-iframe');
  if (window.location.hash === hash) {
    if (reloadCurrent && frame) frame.src = page.url;
    return;
  }
  requestEditorNavigation(() => {
    holdEditorOutline(hash);
    window.location.hash = hash;

    // Browser Back can change the document inside the frame while leaving Tina's src unchanged.
    const destination = new URL(page.url, window.location.origin).href;
    if (frame?.src === destination && frame.contentDocument?.URL !== destination) frame.src = page.url;
  });
}

function createEditorDataHook<T>(load: (signal: AbortSignal) => Promise<T | undefined>) {
  const listeners = new Set<() => void>();
  let data: T | undefined;
  let request: AbortController | undefined;
  let requestedFor: string | undefined;

  function refresh() {
    request?.abort();
    const next = new AbortController();
    request = next;
    requestedFor = window.location.hash;
    void load(next.signal).then((result) => {
      if (next.signal.aborted) return;
      if (result === undefined) {
        requestedFor = undefined;
        return;
      }
      data = result;
      listeners.forEach((listener) => listener());
    });
  }

  function onContentUpdate(event: MessageEvent) {
    const frame = document.querySelector<HTMLIFrameElement>('#tina-iframe');
    if (event.origin === window.location.origin && event.source === frame?.contentWindow &&
      event.data?.type === 'dalayon:content-updated') refresh();
  }

  function subscribe(listener: () => void) {
    if (!listeners.size) {
      window.addEventListener('message', onContentUpdate);
      window.addEventListener('dalayon:cloud-content-saved', refresh);
    }
    listeners.add(listener);
    if (requestedFor !== window.location.hash) refresh();
    return () => {
      listeners.delete(listener);
      if (listeners.size) return;
      window.removeEventListener('message', onContentUpdate);
      window.removeEventListener('dalayon:cloud-content-saved', refresh);
      // A field can remount on the same page. Keep its cached options across those remounts.
      if (!document.getElementById('tina-iframe')) {
        request?.abort();
        requestedFor = undefined;
      }
    };
  }

  return () => useSyncExternalStore(subscribe, () => data, () => undefined);
}

export const useEditorPages = createEditorDataHook(getEditorPages);
export const useEditorArticleCategories = createEditorDataHook(getEditorArticleCategories);
