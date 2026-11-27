import { sectionImagePath } from './section-media';

export type SeoDefaults = {
  description?: string | null;
  image?: string | null;
};

export type SeoPage = {
  title: string;
  seo?: (SeoDefaults & { title?: string | null }) | null;
  summary?: string | null;
  cover?: string | null;
};

export function getPageMetadata(page: SeoPage, fallbackTitle: string, defaults?: SeoDefaults | null) {
  return {
    title: page.seo?.title?.trim() || fallbackTitle,
    description: page.seo?.description?.trim() || page.summary?.trim() || defaults?.description?.trim(),
    imagePath: sectionImagePath(page.seo?.image) ?? sectionImagePath(page.cover) ?? sectionImagePath(defaults?.image),
  };
}
