import type { ArticleCollection } from './editor-pages';

export const allArticleCategories = 'all';
export const uncategorizedArticle = 'uncategorized';

export type RemovedCategories = readonly (string | null)[] | null | undefined;
export type RemovedArticleCategories = Partial<Record<ArticleCollection, RemovedCategories>>;
export type EditorArticleCategories = {
  categories: Record<ArticleCollection, (string | null | undefined)[]>;
  removed?: RemovedArticleCategories | null;
};

const uncategorized = { value: uncategorizedArticle, label: 'Uncategorized' };
const blogCategories = [
  { value: 'news', label: 'News' },
  { value: 'services', label: 'Services' },
  { value: 'documentation', label: 'Documentation' },
];

export function cleanArticleCategory(value?: string | null) {
  return value?.trim().normalize().replace(/\s+/g, ' ') ?? '';
}

export function articleCategoryKey(value?: string | null) {
  return cleanArticleCategory(value).toLowerCase() || uncategorizedArticle;
}

export function isArticleCategoryRemoved(value: string | null | undefined, removed: RemovedCategories) {
  const key = articleCategoryKey(value);
  return key !== uncategorizedArticle && key !== allArticleCategories &&
    removed?.some((category) => articleCategoryKey(category) === key) === true;
}

export function visibleArticleCategory(value: string | null | undefined, removed: RemovedCategories) {
  return isArticleCategoryRemoved(value, removed) ? undefined : value;
}

export function articleCategoryLabel(value: string | null | undefined, collection: ArticleCollection) {
  const key = articleCategoryKey(value);
  if (key === uncategorizedArticle) return;
  const preset = collection === 'blog' ? blogCategories.find((category) => category.value === key) : undefined;
  return preset?.label ?? cleanArticleCategory(value);
}

export function articleCategoryOptions(values: ReadonlyArray<string | null | undefined>, collection: ArticleCollection) {
  const defaults = collection === 'blog' ? [uncategorized, ...blogCategories] : [uncategorized];
  const options = new Map(defaults.map((category) => [category.value, category]));
  for (const value of values) {
    const key = articleCategoryKey(value);
    if (key === allArticleCategories || options.has(key)) continue;
    const name = cleanArticleCategory(value);
    options.set(key, { value: name, label: name });
  }
  return [...options.values()];
}

export function filterArticleCategories<T extends { category?: string | null }>(entries: T[], filter?: string | null) {
  if (!filter || filter === allArticleCategories) return entries;
  const key = articleCategoryKey(filter);
  return entries.filter(({ category }) => articleCategoryKey(category) === key);
}
