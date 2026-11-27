import settings from '../content/settings/site.json';
import type { SeoDefaults } from './seo';
import type { SiteAppearance } from './site-theme';

type SiteBrand = {
  siteName?: string | null;
  logo?: string | null;
  logoHeightDesktop?: number | null;
  logoHeightMobile?: number | null;
  favicon?: string | null;
};

export type SiteSettings = SiteAppearance & {
  brand?: SiteBrand | null;
  seo?: SeoDefaults | null;
  navigation?: { inquiryEmail?: string | null } | null;
};

export const siteSettings: SiteSettings = settings;

export function getSiteName(settings: SiteSettings) {
  return settings.brand?.siteName?.trim() || 'DALAYON';
}
