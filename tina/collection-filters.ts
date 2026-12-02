import type { TinaCMS } from 'tinacms';
import { articleCategoryKey, articleCategoryLabel } from '../src/lib/article-categories';
import type { EditorPage } from '../src/lib/editor-pages';
import { visibilityBadges } from './publishing-status';

type Collection = 'sitePage' | 'blog' | 'project';
const selectStyle = 'rounded border border-gray-200 bg-white px-3 py-2 text-sm';
const routePrefixes = { sitePage: '/_cms/pages/', blog: '/_cms/blog/', project: '/_cms/work/' };
const sortableFields = ['author', 'category', 'date', 'featured', 'showInNavigation', 'hideTitle'] as const;

function sortDocuments(entries: EditorPage[], sorting?: string) {
  const { name, order } = JSON.parse(sorting || '{}') as { name?: string; order?: string };
  const value = (entry: EditorPage) => {
    if (name === 'title') return entry.name;
    if (name === 'draft') return entry.publishedUrl ? '0' : '1';
    const field = sortableFields.find((field) => field === name);
    return field ? String(entry[field] ?? '') : entry.path;
  };
  return entries.sort((a, b) => value(a).localeCompare(value(b)) * (order === 'desc' ? -1 : 1) || a.name.localeCompare(b.name));
}

function selectControl(label: string, options: Array<[string, string]>) {
  const wrapper = document.createElement('label');
  wrapper.className = 'grid gap-1 text-sm font-semibold';
  const select = document.createElement('select');
  select.className = selectStyle;
  select.append(...options.map(([value, title]) => new Option(title, value)));
  wrapper.append(label, select);
  return { wrapper, select };
}

export function createCollectionFilters(root: HTMLElement, cms: TinaCMS) {
  const layout = document.createElement('div');
  // Match Tina's centered collection table and search toolbar.
  layout.className = 'w-full mx-auto max-w-screen-xl';
  layout.dataset.dalayonCollectionFilters = '';
  const controls = document.createElement('div');
  controls.className = 'flex flex-wrap items-end gap-3 pb-4';
  const results = document.createElement('section');
  results.setAttribute('aria-label', 'Filtered documents');
  const status = selectControl('Visibility', [['', 'All statuses'], ['draft', 'Draft'], ['published', 'Published']]);
  const category = selectControl('Category', [['', 'All categories']]);
  controls.append(status.wrapper, category.wrapper);
  const note = document.createElement('p');
  note.setAttribute('role', 'status');
  note.className = 'mb-2 text-sm text-gray-600';
  const list = document.createElement('ul');
  list.className = 'grid gap-2';
  results.append(note, list);
  layout.append(controls, results);

  let collection: Collection | undefined;
  let metadata: Map<string, EditorPage> | undefined;
  let native: HTMLElement | undefined;
  let searchForm: HTMLFormElement | null = null;
  let searchQuery = '';
  let searchMatches: Set<string> | undefined;
  let searchError = false;
  let searchVersion = 0;
  let previousCategories = '';
  let previousResult = '';
  let folder = '';

  function render() {
    const filtered = Boolean(collection && metadata && (status.select.value || category.select.value));
    if (native) native.hidden = filtered;
    results.hidden = !filtered;
    if (!filtered || !metadata || !collection) return;
    const routePrefix = routePrefixes[collection];
    const prefix = folder ? folder + '/' : '';
    const matching = [...metadata.values()].filter((entry) => {
      const relativePath = entry.path.split('/').slice(3).join('/');
      return entry.url.startsWith(routePrefix) &&
        (!prefix || relativePath.startsWith(prefix)) &&
        (!status.select.value || Boolean(entry.publishedUrl) === (status.select.value === 'published')) &&
        (!category.select.value || articleCategoryKey(entry.category) === category.select.value) &&
        (!searchQuery || searchMatches?.has(relativePath));
    });
    const matches = sortDocuments(matching, root.querySelector<HTMLSelectElement>('select[name="sort"]')?.value);
    const message = searchError ? 'Search is unavailable. Clear the search to view filtered documents.'
      : searchQuery && !searchMatches ? 'Searching filtered documents…'
        : matches.length + (matches.length === 1 ? ' matching document' : ' matching documents');
    const signature = JSON.stringify([collection, message, matches.map(({ name, path, category, publishedUrl }) => [name, path, category, publishedUrl])]);
    if (signature === previousResult) return;
    previousResult = signature;
    note.textContent = message;
    list.replaceChildren(...matches.map((entry) => {
      const item = document.createElement('li');
      item.className = 'rounded border border-gray-200 bg-white p-3';
      const link = document.createElement('a');
      link.href = '#/~' + entry.url;
      link.textContent = entry.name;
      link.className = 'text-blue-700 hover:underline';
      const detail = document.createElement('div');
      detail.className = 'mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-600';
      const path = document.createElement('span');
      path.textContent = entry.path;
      const badge = visibilityBadges[entry.publishedUrl ? 'published' : 'draft'];
      const pill = document.createElement('span');
      pill.textContent = badge.label;
      pill.className = 'rounded-full px-2 py-1 font-semibold';
      pill.style.color = badge.color;
      pill.style.backgroundColor = badge.backgroundColor;
      detail.append(path, pill);
      if (collection && collection !== 'sitePage') detail.append(articleCategoryLabel(entry.category, collection) ?? 'Uncategorized');
      item.append(link, detail);
      return item;
    }));
  }

  async function updateSearch(query: string) {
    if (searchQuery === query && (searchMatches || !query)) return;
    const version = ++searchVersion;
    searchQuery = query;
    searchMatches = undefined;
    searchError = false;
    render();
    if (!query || !collection) return;
    const matches = new Set<string>();
    let cursor: string | undefined;
    try {
      do {
        const response = await cms.api.search.query(query, { collection, cursor, limit: 50 });
        if (version !== searchVersion) return;
        for (const { _id } of response?.results ?? []) {
          if (typeof _id === 'string' && _id.startsWith(collection + ':')) matches.add(_id.slice(collection.length + 1));
        }
        const next = response?.nextCursor || undefined;
        cursor = next === cursor ? undefined : next;
      } while (cursor);
      searchMatches = matches;
    } catch {
      if (version !== searchVersion) return;
      searchError = true;
    }
    render();
  }

  const readQuery = () => searchForm?.querySelector<HTMLInputElement>('input[name="search"]')?.value.trim() ?? '';
  controls.addEventListener('change', () => {
    const query = readQuery();
    if (query !== searchQuery && (status.select.value || category.select.value)) void updateSearch(query);
    else render();
  });
  root.addEventListener('submit', (event) => { if (event.target === searchForm) void updateSearch(readQuery()); }, true);
  root.addEventListener('change', (event) => {
    if (event.target instanceof HTMLSelectElement && event.target.name === 'sort') render();
  });
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement && event.target.form === searchForm) void updateSearch(readQuery());
  }, true);
  root.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    // Tina's clear-search control is an untyped button that prevents its native submit.
    if (button && searchForm?.contains(button) && !button.getAttribute('type') && !button.textContent?.trim()) void updateSearch('');
  }, true);

  return (active: Collection | undefined, entries: Map<string, EditorPage> | undefined) => {
    if (active !== collection) {
      collection = active;
      status.select.value = '';
      category.select.value = '';
      ++searchVersion;
      searchQuery = '';
      searchMatches = undefined;
      searchError = false;
    }
    const folderPath = window.location.hash.match(/\/~\/(.+)$/)?.[1] ?? '';
    try { folder = decodeURIComponent(folderPath); } catch { folder = folderPath; }
    metadata = entries;
    searchForm = active ? root.querySelector<HTMLFormElement>('form:has(input[name="search"])') : null;
    const body = searchForm?.closest('[class~="pt-4"][class~="pb-2"]')?.nextElementSibling;
    const next = body?.querySelector<HTMLElement>(':scope > .max-w-screen-xl:not([data-dalayon-collection-filters])');
    if (native !== next && native) native.hidden = false;
    native = next ?? undefined;
    if (!active || !native) {
      layout.remove();
      return;
    }
    if (layout.nextElementSibling !== native) native.before(layout);
    controls.hidden = !entries;
    category.wrapper.hidden = active === 'sitePage';
    const options = new Map<string, string>();
    if (active !== 'sitePage') {
      for (const entry of entries?.values() ?? []) {
        if (!entry.url.startsWith(routePrefixes[active])) continue;
        options.set(articleCategoryKey(entry.category), articleCategoryLabel(entry.category, active) ?? 'Uncategorized');
      }
    }
    const categoryChoices = [...options].sort((a, b) => a[1].localeCompare(b[1]));
    const signature = JSON.stringify(categoryChoices);
    if (signature !== previousCategories) {
      previousCategories = signature;
      const selected = category.select.value;
      category.select.replaceChildren(new Option('All categories', ''), ...categoryChoices.map(([value, label]) => new Option(label, value)));
      category.select.value = options.has(selected) ? selected : '';
    }
    render();
  };
}
