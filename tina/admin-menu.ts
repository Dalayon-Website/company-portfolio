import { createCollectionListUpdater } from './collection-list';

const menuGroups = [
  { firstCollection: 'page', label: 'Main page' },
  { firstCollection: 'sitePage', label: 'Pages' },
  { firstCollection: 'headerGroup', label: 'Global' },
] as const;

const collectionLink = (name: string) => `a[href$="/collections/${name}/~"]`;
const homepageLink = collectionLink('page');
const groupLinks = menuGroups.map(({ firstCollection }) => collectionLink(firstCollection)).join(',');
let menuObserver: MutationObserver | undefined;
const searchableCollections = new Set(['sitePage', 'project', 'blog']);

function updateCollectionSearch(root: HTMLElement) {
  const collection = window.location.hash.match(/^#\/collections\/([^/?#]+)/)?.[1];
  const allowed = searchableCollections.has(collection ?? '');
  root.toggleAttribute('data-dalayon-collection-search', allowed);
  if (allowed) root.querySelector('form input[name="search"][placeholder="Search..."]')?.setAttribute('aria-label', 'Search documents');
}

function scopeCollectionSearch(root: HTMLElement) {

  if (!document.querySelector('[data-dalayon-collection-search-styles]')) {
    // Tina's search switch applies to every collection, so scope its native form to these three lists.
    const style = document.createElement('style');
    style.setAttribute('data-dalayon-collection-search-styles', '');
    style.textContent = '#root:not([data-dalayon-collection-search]) form:has(input[name="search"][placeholder="Search..."]) { display: none; }';
    document.head.append(style);
    window.addEventListener('hashchange', () => updateCollectionSearch(root));
  }
  updateCollectionSearch(root);
}

function groupCollections(list: HTMLUListElement) {
  const originalHeading = list.previousElementSibling;
  if (!(originalHeading instanceof HTMLElement) || originalHeading.tagName !== 'H4' ||
    originalHeading.textContent?.trim() !== 'Collections') return;

  const rows = menuGroups.map(({ firstCollection }) => list.querySelector(collectionLink(firstCollection))?.closest('li'));
  if (!rows.every(row => row?.parentElement === list)) return;

  // Keep Tina's own links and routing. Insert headings between the native menu rows.
  for (const [index, { firstCollection, label }] of menuGroups.entries()) {
    const row = rows[index];
    if (!row) continue;
    const existing = list.querySelector(`[data-dalayon-menu-group="${firstCollection}"]`);
    if (existing) {
      if (existing.nextElementSibling !== row) row.before(existing);
      continue;
    }
    const item = document.createElement('li');
    item.setAttribute('role', 'presentation');
    item.dataset.dalayonMenuGroup = firstCollection;
    item.style.marginBlockStart = index === 0 ? '2rem' : '1rem';
    item.style.marginBlockEnd = '-0.25rem';

    const heading = document.createElement('h4');
    heading.className = 'uppercase font-sans font-bold text-sm text-gray-700';
    heading.textContent = label;
    item.append(heading);
    row.before(item);
  }

  originalHeading.style.display = 'none';
}

function groupMenus(root: HTMLElement) {
  // The visual editor and the document list each have their own menu.
  for (const link of root.querySelectorAll(homepageLink)) {
    const list = link.closest('ul');
    if (list) groupCollections(list);
  }
}

export function organizeAdminMenu() {
  if (typeof document === 'undefined') return;
  const root = document.getElementById('root');
  if (!root) return;
  scopeCollectionSearch(root);
  const updateCollectionList = createCollectionListUpdater(root);

  menuObserver?.disconnect();
  menuObserver = new MutationObserver((changes) => {
    updateCollectionSearch(root);
    updateCollectionList();
    if (changes.some(({ addedNodes }) => Array.from(addedNodes).some(node =>
      node instanceof Element && (node.matches(groupLinks) || node.querySelector(groupLinks))))) {
      groupMenus(root);
    }
  });
  menuObserver.observe(root, { childList: true, subtree: true });
  groupMenus(root);
  updateCollectionList();
}
