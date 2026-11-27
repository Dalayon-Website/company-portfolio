import header from '../content/header/header.json';
import footer from '../content/footer/footer.json';
import type { SectionType } from './page-sections';
import type { SectionLayout } from './section-layout';
import type { SiteLinkInput } from './site-links';

export type LayoutSection = SectionType & {
  heading?: string | null;
  text?: string | null;
  links?: ReadonlyArray<SiteLinkInput | null> | null;
  socialLinks?: ReadonlyArray<SiteLinkInput | null> | null;
  layout?: SectionLayout | null;
};

export type LayoutGroup = {
  sections?: ReadonlyArray<LayoutSection | null> | null;
};

export const headerGroup: LayoutGroup = header;
export const footerGroup: LayoutGroup = footer;
