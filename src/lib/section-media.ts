import { isExternalSiteLink, isInternalSiteLink } from './site-links';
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
  if (!path) return undefined;

  if (isInternalSiteLink(path)) {
    const pathname = new URL(path, 'https://example.invalid').pathname;
    return pathname.startsWith('/uploads/') && pathname !== '/uploads/' ? path : undefined;
  }

  if (!isExternalSiteLink(path)) return undefined;
  const asset = new URL(path);
  // TinaCloud expands repo-backed media paths to its project asset origin.
  if (asset.origin !== 'https://assets.tina.io' || asset.username || asset.password) return undefined;
  if (!/^\/[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}\/.+/i.test(asset.pathname)) return undefined;
  return asset.href;
}
