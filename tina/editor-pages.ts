import { useEffect, useState } from 'react';
import type { EditorPage } from '../src/lib/editor-pages';

export function useEditorPages() {
  const [pages, setPages] = useState<EditorPage[]>();

  useEffect(() => {
    const abort = new AbortController();
    fetch('/_cms/page-options', { signal: abort.signal }).then(async (response) => {
      if (response.ok) setPages(await response.json());
    }).catch(() => {
      // Users can enter a destination manually when the page list is unavailable.
    });
    return () => abort.abort();
  }, []);

  return pages;
}
