import type { SectionLayout } from './section-layout';
import type { SectionPhotoData } from './section-media';
import type { RichCopy } from './rich-copy';

export type SectionType = {
  _template?: string | null;
  __typename?: string | null;
  hidden?: boolean | null;
};

type MediaOverlay = {
  mode?: string | null;
  color?: string | null;
  opacity?: number | null;
  direction?: string | null;
};

export type SlideshowSlide = SectionPhotoData & {
  mobileImage?: string | null;
  heading?: RichCopy;
  text?: RichCopy;
  buttonLabel?: string | null;
  href?: string | null;
  linkSlide?: boolean | null;
  typography?: Pick<SectionLayout, 'headingSize' | 'textSize' | 'buttonTextSize'> | null;
  colors?: {
    heading?: string | null;
    text?: string | null;
    buttonBackground?: string | null;
    buttonText?: string | null;
    buttonBorder?: string | null;
    buttonHoverBackground?: string | null;
    buttonHoverText?: string | null;
    buttonHoverBorder?: string | null;
  } | null;
  position?: { horizontal?: string | null; vertical?: string | null } | null;
  overlay?: MediaOverlay | null;
};

export type PageSection = SectionType & SectionPhotoData & {
  heading?: RichCopy;
  body?: RichCopy;
  eyebrow?: RichCopy;
  supportingText?: RichCopy;
  layout?: (SectionLayout & {
    imagePosition?: string | null;
    alignment?: string | null;
    minimumHeight?: string | null;
    horizontalPosition?: string | null;
    verticalPosition?: string | null;
    slideHeight?: string | null;
    contentPosition?: string | null;
  }) | null;
  buttonLabel?: string | null;
  buttonHref?: string | null;
  primaryHref?: string | null;
  buttonStyle?: string | null;
  buttons?: { secondaryLabel?: string | null; secondaryHref?: string | null } | null;
  media?: (SectionPhotoData & { mobileImage?: string | null; ratio?: string | null }) | null;
  colors?: {
    background?: string | null;
    text?: string | null;
    customBackground?: string | null;
    customText?: string | null;
    overlay?: MediaOverlay | null;
  } | null;
  photos?: ReadonlyArray<SectionPhotoData | null> | null;
  slides?: ReadonlyArray<SlideshowSlide | null> | null;
  playback?: {
    navigation?: string | null;
    controlsPosition?: string | null;
    arrowVisibility?: string | null;
    draggable?: boolean | null;
    loop?: boolean | null;
    autoRotate?: boolean | null;
    hidePlayPause?: boolean | null;
    interval?: string | null;
  } | null;
  email?: string | null;
};

export type PageTemplate = {
  title?: string;
  hideTitle?: boolean | null;
  sections?: ReadonlyArray<PageSection | null> | null;
};

export const defaultStorySections = [{ _template: 'story' }];

export function getHeroImagePosition(value?: string | null) {
  return value || 'banner';
}

export function getSectionType(section: SectionType) {
  return section._template ?? section.__typename?.match(/Sections([A-Z].*)$/)?.[1].toLowerCase();
}
