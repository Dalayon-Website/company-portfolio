import type { SectionLayout } from './section-layout';
import type { SectionPhotoData } from './section-media';

export type SectionType = {
  _template?: string | null;
  __typename?: string | null;
  hidden?: boolean | null;
};

export type PageSection = SectionType & SectionPhotoData & {
  heading?: string | null;
  body?: string | null;
  eyebrow?: string | null;
  supportingText?: string | null;
  layout?: SectionLayout | null;
  buttonLabel?: string | null;
  buttonHref?: string | null;
  buttonStyle?: string | null;
  photos?: ReadonlyArray<SectionPhotoData | null> | null;
  email?: string | null;
};

export type PageTemplate = {
  title?: string;
  hideTitle?: boolean | null;
  sections?: ReadonlyArray<PageSection | null> | null;
};

export const defaultStorySections = [{ _template: 'story' }];

export function getSectionType(section: SectionType) {
  return section._template ?? section.__typename?.match(/Sections([A-Z].*)$/)?.[1].toLowerCase();
}
