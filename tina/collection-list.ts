import { articleCategoryLabel } from '../src/lib/article-categories';
import type { TinaCMS } from 'tinacms';
import { articleDirectories, templatePreviewPath, type EditorialCollection, type EditorPage } from '../src/lib/editor-pages';
import { getEditorPages } from './editor-pages';
import { visibilityBadges } from './publishing-status';
import { createCollectionFilters, reconcileCollectionEntries } from './collection-filters';
import { createCollectionFolders } from './collection-folders';

const collectionDirectories = { ...articleDirectories, sitePage: 'src/content/site-pages/' };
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

function addCollectionColumns(root: HTMLElement, collection: EditorialCollection, entries: Map<string, EditorPage> | undefined) {
  const table = Array.from(root.querySelectorAll('table')).find((candidate) =>
    Array.from(candidate.tHead?.rows[0]?.cells ?? []).some((cell) => cell.textContent === 'Template'));
  const header = table?.tHead?.rows[0];
  if (!table || !header) return;
  const pages = collection === 'sitePage';
  header.lastElementChild?.setAttribute('aria-label', 'Actions');

  for (const label of pages ? ['Status'] : ['Category', 'Status']) {
    const cell = metadataCell(header, 'th', label);
    cell.scope = 'col';
    cell.className = header.cells[0].className;
    if (cell.textContent !== label) cell.textContent = label;
  }

  for (const row of table.tBodies[0]?.rows ?? []) {
    const titleCell = row.cells[0];
    const path = titleCell?.querySelector('a > span > span:last-child')?.textContent?.trim();
    const link = titleCell?.querySelector<HTMLAnchorElement>('a');
    if (link && !link.hasAttribute('href')) {
      const preview = path && templatePreviewPath(path);
      const folder = row.cells[1]?.colSpan === 4 ? row.cells[1]?.firstElementChild?.textContent?.trim() : undefined;
      const href = preview ? '#/~' + preview : folder?.startsWith('/')
        ? `#/collections/${collection}/~/${folder.slice(1).split('/').map(encodeURIComponent).join('/')}` : undefined;
      if (href) {
        link.dataset.dalayonCollectionLink = '';
        link.href = href;
      }
    }
    if (!path?.startsWith(collectionDirectories[collection])) continue;
    const entry = entries?.get(path);
    const title = titleCell.querySelector('a > span > span:first-child')?.textContent?.trim();
    const actions = row.lastElementChild?.querySelector('button[aria-haspopup]');
    actions?.setAttribute('aria-label', title ? `Actions for ${title}` : 'Document actions');
    if (collection !== 'sitePage') {
      const category = metadataCell(row, 'td', 'Category');
      category.className = 'px-3 py-3 text-sm text-gray-900';
      const categoryLabel = entry ? articleCategoryLabel(entry.category, collection) ?? 'Uncategorized' : '—';
      if (category.textContent !== categoryLabel) category.textContent = categoryLabel;
      let caption = titleCell.querySelector('[data-dalayon-title-category]');
      if (!caption) {
        caption = document.createElement('span');
        caption.setAttribute('data-dalayon-title-category', '');
        titleCell.append(caption);
      }
      const categoryText = entry ? categoryLabel : '';
      if (caption.textContent !== categoryText) caption.textContent = categoryText;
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

export function createCollectionListUpdater(root: HTMLElement, cms: TinaCMS, signal: AbortSignal) {
  const updateFilters = createCollectionFilters(root, cms);
  const updateFolders = createCollectionFolders(root, cms, signal);
  let active: EditorialCollection | undefined;
  let projectRoute: string | undefined;
  let request: AbortController | undefined;
  let entries: Map<string, EditorPage> | undefined;

  function refresh(collection: EditorialCollection) {
    const next = new AbortController();
    request = next;
    void getEditorPages(next.signal, collection).then((pages) => {
      if (next.signal.aborted || !pages || currentStatusCollection() !== collection) return;
      entries = new Map(reconcileCollectionEntries(pages).map((entry) => [entry.path, entry]));
      addCollectionColumns(root, collection, entries);
      updateFilters(collection, entries);
    });
  }

  root.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[data-dalayon-collection-link]') : null;
    if (!link) return;
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) event.stopPropagation();
    else event.preventDefault(); // Tina's own click handler supplies routing and folder history.
  }, { capture: true, signal });

  return () => {
    const collection = currentStatusCollection();
    const nextProjectRoute = collection === 'project' ? window.location.hash : undefined;
    const changedCollection = active !== collection;
    if (changedCollection) {
      root.querySelectorAll('[data-dalayon-collection-column]').forEach((cell) => cell.remove());
      entries = undefined;
      active = collection;
    }
    if (changedCollection || projectRoute !== nextProjectRoute) {
      projectRoute = nextProjectRoute;
      request?.abort();
      if (active) refresh(active);
    }
    if (active) addCollectionColumns(root, active, entries);
    updateFilters(active, entries);
    updateFolders(active);
  };
}
