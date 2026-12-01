import { isInternalSiteLink } from './site-links';
import type { RichCopy } from './rich-copy';

export type SectionPhotoData = {
  image?: string | null;
  mobileImage?: string | null;
  alt?: string | null;
  caption?: RichCopy;
  hidden?: boolean | null;
};

export function sectionImagePath(image?: string | null) {
  const path = image?.trim();
  if (!path || !isInternalSiteLink(path)) return undefined;

  const pathname = new URL(path, 'https://example.invalid').pathname;
  return pathname.startsWith('/uploads/') && pathname !== '/uploads/' ? path : undefined;
}
