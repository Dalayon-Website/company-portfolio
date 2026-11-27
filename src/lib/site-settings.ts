import settings from '../content/settings/site.json';
import type { SiteAppearance } from './site-theme';

export type SiteLink = {
  label: string;
  href: string;
};

type SiteBrand = {
  siteName?: string | null;
  logo?: string | null;
  favicon?: string | null;
};

export type SiteSettings = SiteAppearance & {
  brand?: SiteBrand | null;
  navigation?: { inquiryEmail?: string | null } | null;
};

export const siteSettings: SiteSettings = settings;

export function getSiteName(settings: SiteSettings) {
  return settings.brand?.siteName?.trim() || 'DALAYON';
}
