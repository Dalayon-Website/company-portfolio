import { articleCategoryLabel } from '../src/lib/article-categories';
import type { TinaCMS } from 'tinacms';
import { articleDirectories, type EditorPage } from '../src/lib/editor-pages';
import { getEditorPages } from './editor-pages';
import { visibilityBadges } from './publishing-status';
import { createCollectionFilters } from './collection-filters';

const collectionDirectories = { ...articleDirectories, sitePage: 'src/content/site-pages/' };
type StatusCollection = keyof typeof collectionDirectories;

function currentStatusCollection() {
  const name = window.location.hash.match(/^#\/collections\/([^/?#]+)/)?.[1];
  return name === 'blog' || name === 'project' || name === 'sitePage' ? name : undefined;
}

function metadataCell(row: HTMLTableRowElement, tag: 'td' | 'th', name: string) {
  const existing = row.querySelector<HTMLTableCellElement>(`[data-dalayon-collection-column="${name}"]`);
  if (existing) return existing;
  const cell = document.createElement(tag);
  cell.dataset.dalayonCollectionColumn = name;
  row.insertBefore(cell, row.lastElementChild);
  return cell;
}

function addCollectionColumns(root: HTMLElement, collection: StatusCollection, entries: Map<string, EditorPage> | undefined) {
  const table = Array.from(root.querySelectorAll('table')).find((candidate) =>
    Array.from(candidate.tHead?.rows[0]?.cells ?? []).some((cell) => cell.textContent === 'Template'));
  const header = table?.tHead?.rows[0];
  if (!table || !header) return;

  for (const label of collection === 'sitePage' ? ['Status'] : ['Category', 'Status']) {
    const cell = metadataCell(header, 'th', label);
    cell.scope = 'col';
    cell.className = header.cells[0].className;
    if (cell.textContent !== label) cell.textContent = label;
  }

  for (const row of table.tBodies[0]?.rows ?? []) {
    const path = row.cells[0]?.querySelector('a > span > span:last-child')?.textContent?.trim();
    if (!path?.startsWith(collectionDirectories[collection])) continue;
    const entry = entries?.get(path);
    if (collection !== 'sitePage') {
      const category = metadataCell(row, 'td', 'Category');
      category.className = 'px-3 py-3 text-sm text-gray-900';
      const categoryLabel = entry ? articleCategoryLabel(entry.category, collection) ?? 'Uncategorized' : '—';
      if (category.textContent !== categoryLabel) category.textContent = categoryLabel;
    }

    const status = metadataCell(row, 'td', 'Status');
    status.className = 'px-3 py-3 whitespace-nowrap';
    const badge = entry ? visibilityBadges[entry.publishedUrl ? 'published' : 'draft'] : undefined;
    const label = badge?.label ?? '—';
    if (status.textContent === label) continue;
    const pill = document.createElement('span');
    pill.textContent = label;
    if (badge) {
      pill.className = 'inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold';
      pill.style.backgroundColor = badge.backgroundColor;
      pill.style.color = badge.color;
    }
    status.replaceChildren(pill);
  }
}

export function createCollectionListUpdater(root: HTMLElement, cms: TinaCMS) {
  const updateFilters = createCollectionFilters(root, cms);
  let active: StatusCollection | undefined;
  let request: AbortController | undefined;
  let entries: Map<string, EditorPage> | undefined;

  function refresh(collection: StatusCollection) {
    const next = new AbortController();
    request = next;
    void getEditorPages(next.signal).then((pages) => {
      if (next.signal.aborted || !pages || currentStatusCollection() !== collection) return;
      entries = new Map(pages.map((entry) => [entry.path, entry]));
      addCollectionColumns(root, collection, entries);
      updateFilters(collection, entries);
    });
  }

  return () => {
    const collection = currentStatusCollection();
    if (active !== collection) {
      root.querySelectorAll('[data-dalayon-collection-column]').forEach((cell) => cell.remove());
      request?.abort();
      entries = undefined;
      active = collection;
      if (active) refresh(active);
    }
    if (active) addCollectionColumns(root, active, entries);
    updateFilters(active, entries);
  };
}
