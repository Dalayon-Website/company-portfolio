import settings from '../content/settings/site.json';

export type SiteLink = {
  label: string;
  href: string;
};

export type SiteSettings = {
  siteName: string;
  logo?: string | null;
  inquiryEmail?: string | null;
  footerText?: string | null;
  headerLinks?: ReadonlyArray<SiteLink | null> | null;
  footerLinks?: ReadonlyArray<SiteLink | null> | null;
  socialLinks?: ReadonlyArray<SiteLink | null> | null;
};

export const siteSettings: SiteSettings = settings;
