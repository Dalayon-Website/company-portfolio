import { parseCopy } from './markdown-copy';
import { copyText, type RichCopy } from './rich-copy';
import { sectionImagePath } from './section-media';

export type SeoDefaults = {
  description?: string | null;
  image?: string | null;
};

export type SeoPage = {
  title: string;
  seo?: (SeoDefaults & { title?: string | null }) | null;
  summary?: RichCopy;
  cover?: string | null;
};

export function getPageMetadata(page: SeoPage, fallbackTitle: string, defaults?: SeoDefaults | null) {
  return {
    title: page.seo?.title?.trim() || fallbackTitle,
    description: page.seo?.description?.trim() || copyText(parseCopy(page.summary)) || defaults?.description?.trim(),
    imagePath: sectionImagePath(page.seo?.image) ?? sectionImagePath(page.cover) ?? sectionImagePath(defaults?.image),
  };
}
