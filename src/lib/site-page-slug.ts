const reservedSlugs = new Set(['home', 'work', 'admin', 'tina-island', '404']);
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isSitePageSlug(slug: string) {
  return slugPattern.test(slug) && !reservedSlugs.has(slug);
}

export function makeSitePageSlug(value: string) {
  const slug = value.normalize('NFKD')
    .toLowerCase()
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  return reservedSlugs.has(slug) ? slug + '-page' : slug;
}
