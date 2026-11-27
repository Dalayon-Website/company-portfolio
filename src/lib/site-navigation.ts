import { getProjects, projectPath } from './projects';
import { getSitePages } from './site-pages';
import { isExternalSiteLink, isInternalSiteLink } from './site-links';
import type { SiteLink } from './site-settings';

type LinkList = ReadonlyArray<SiteLink | null> | null | undefined;

function linkPath(href: string) {
  const path = new URL(href, 'https://example.invalid').pathname;
  return path.endsWith('/') ? path : path + '/';
}

export async function getPublishedNavigation() {
  const [pages, projects] = await Promise.all([getSitePages(), getProjects()]);
  const publishedPages = pages.filter(({ data }) => !data.draft);
  const publishedPaths = new Set([
    '/',
    '/work/',
    ...publishedPages.map(({ id }) => '/' + id + '/'),
    ...projects.filter(({ data }) => !data.draft).map(projectPath),
  ]);

  return { publishedPages, publishedPaths };
}

export function getVisibleLinks(links: LinkList, publishedPaths?: ReadonlySet<string>) {
  return (links ?? []).filter((link): link is SiteLink => {
    if (!link?.label?.trim() || !link.href?.trim()) return false;
    const href = link.href.trim();
    return isExternalSiteLink(href) ||
      (isInternalSiteLink(href) && publishedPaths?.has(linkPath(href)) === true);
  });
}

export async function getHeaderLinks(links: LinkList) {
  const { publishedPages, publishedPaths } = await getPublishedNavigation();
  const header = getVisibleLinks(links, publishedPaths);
  const headerPaths = new Set(header.map(({ href }) => href.trim()).filter(isInternalSiteLink).map(linkPath));
  const automaticLinks = publishedPages
    .filter(({ id, data }) => data.showInNavigation && !headerPaths.has('/' + id + '/'))
    .sort((a, b) => a.data.title.localeCompare(b.data.title))
    .map(({ id, data }) => ({ label: data.title, href: '/' + id + '/' }));

  return [...header, ...automaticLinks];
}
