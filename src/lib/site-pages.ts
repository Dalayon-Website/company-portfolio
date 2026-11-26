import { getCollection } from 'astro:content';

export function getSitePages() {
  return getCollection('sitePages', ({ data }) => import.meta.env.DEV || !data.draft);
}
