import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { isSitePageSlug } from './lib/site-page-slug';

const photo = z.object({
  image: z.string().nullish(),
  alt: z.string().nullish(),
  caption: z.string().nullish(),
  hidden: z.boolean().nullish(),
});

const mediaOverlay = z.object({
  mode: z.enum(['off', 'solid', 'gradient']).nullish(),
  color: z.string().nullish(),
  opacity: z.number().nullish(),
  direction: z.enum(['up', 'down']).nullish(),
});

const sectionLayout = z.object({
  sectionWidth: z.string().nullish(),
  headingSize: z.string().nullish(),
  textSize: z.string().nullish(),
  buttonTextSize: z.string().nullish(),
  topSpacing: z.string().nullish(),
  bottomSpacing: z.string().nullish(),
  topSpacingPixels: z.number().nullish(),
  bottomSpacingPixels: z.number().nullish(),
  mobileTopSpacing: z.string().nullish(),
  mobileBottomSpacing: z.string().nullish(),
  mobileTopSpacingPixels: z.number().nullish(),
  mobileBottomSpacingPixels: z.number().nullish(),
  contentGap: z.string().nullish(),
  mediaWidth: z.string().nullish(),
  imagePosition: z.enum(['stacked', 'left', 'right', 'banner']).nullish(),
  alignment: z.enum(['left', 'center']).nullish(),
  minimumHeight: z.enum(['auto', 'short', 'medium', 'tall', 'full']).nullish(),
  horizontalPosition: z.enum(['left', 'center', 'right']).nullish(),
  verticalPosition: z.enum(['top', 'center', 'bottom']).nullish(),
});

const pageSection = z.object({
  _template: z.enum(['hero', 'work', 'capabilities', 'contact', 'text', 'image', 'gallery', 'cta']),
  heading: z.string().min(1),
  body: z.string().nullish(),
  eyebrow: z.string().nullish(),
  supportingText: z.string().nullish(),
  layout: sectionLayout.nullish(),
  buttonLabel: z.string().nullish(),
  buttonStyle: z.enum(['primary', 'secondary']).nullish(),
  buttons: z.object({
    secondaryLabel: z.string().nullish(),
    secondaryHref: z.string().nullish(),
  }).nullish(),
  media: z.object({
    image: z.string().nullish(),
    mobileImage: z.string().nullish(),
    alt: z.string().nullish(),
    ratio: z.enum(['landscape', 'wide', 'square', 'portrait']).nullish(),
  }).nullish(),
  colors: z.object({
    background: z.string().nullish(),
    text: z.string().nullish(),
    customBackground: z.string().nullish(),
    customText: z.string().nullish(),
    overlay: mediaOverlay.nullish(),
  }).nullish(),
  email: z.string().nullish(),
  buttonHref: z.string().nullish(),
  primaryHref: z.string().nullish(),
  ...photo.shape,
  photos: z.array(photo.nullable()).nullish(),
});

const slideshowSection = z.object({
  _template: z.literal('slideshow'),
  hidden: z.boolean().nullish(),
  layout: sectionLayout.extend({
    slideHeight: z.enum(['adapt', 'adapt-first', 'short', 'medium', 'tall']).nullish(),
    contentPosition: z.enum(['overlay', 'below']).nullish(),
  }).nullish(),
  slides: z.array(photo.extend({
    mobileImage: z.string().nullish(),
    heading: z.string().nullish(),
    text: z.string().nullish(),
    buttonLabel: z.string().nullish(),
    href: z.string().nullish(),
    linkSlide: z.boolean().nullish(),
    typography: sectionLayout.pick({ headingSize: true, textSize: true, buttonTextSize: true }).nullish(),
    colors: z.object({
      heading: z.string().nullish(),
      text: z.string().nullish(),
      buttonBackground: z.string().nullish(),
      buttonText: z.string().nullish(),
      buttonBorder: z.string().nullish(),
      buttonHoverBackground: z.string().nullish(),
      buttonHoverText: z.string().nullish(),
      buttonHoverBorder: z.string().nullish(),
    }).nullish(),
    position: z.object({
      horizontal: z.enum(['left', 'center', 'right']).nullish(),
      vertical: z.enum(['top', 'middle', 'bottom']).nullish(),
    }).nullish(),
    overlay: mediaOverlay.extend({ mode: z.enum(['default', 'off', 'solid', 'gradient']).nullish() }).nullish(),
  }).nullable()).nullish(),
  playback: z.object({
    navigation: z.enum(['both', 'arrows', 'dots', 'arrows-counter', 'counter', 'none']).nullish(),
    controlsPosition: z.enum(['overlay', 'below']).nullish(),
    arrowVisibility: z.enum(['auto', 'always']).nullish(),
    draggable: z.boolean().nullish(),
    loop: z.boolean().nullish(),
    autoRotate: z.boolean().nullish(),
    hidePlayPause: z.boolean().nullish(),
    interval: z.string().nullish(),
  }).nullish(),
});

const sitePageSection = z.union([
  pageSection, slideshowSection,
  pageSection.extend({ _template: z.enum(['listing', 'posts']) }),
]);

const storySection = z.union([
  pageSection, slideshowSection,
  z.object({ _template: z.literal('story'), layout: sectionLayout.nullish(), hidden: z.boolean().nullish() }),
]);

const seo = z.object({
  title: z.string().nullish(),
  description: z.string().nullish(),
  image: z.string().nullish(),
}).nullish();

const sitePages = defineCollection({
  loader: glob({
    base: './src/content/site-pages',
    pattern: '*.json',
    generateId: ({ entry }) => {
      const slug = entry.slice(0, -'.json'.length);
      if (!isSitePageSlug(slug)) {
        throw new Error('Invalid or reserved page filename: ' + entry);
      }
      return slug;
    },
  }),
  schema: z.object({
    title: z.string().min(1),
    hideTitle: z.boolean().nullish(),
    draft: z.boolean().default(true),
    showInNavigation: z.boolean().default(false),
    seo,
    sections: z.array(sitePageSection).default([]),
  }),
});

const story = z.object({
  title: z.string().min(1),
  hideTitle: z.boolean().nullish(),
  summary: z.string().min(1),
  cover: z.string().optional(),
  coverAlt: z.string().optional(),
  draft: z.boolean().default(true),
  seo,
  sections: z.array(storySection).nullish(),
});

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '**/*.md' }),
  schema: story.extend({ featured: z.boolean().default(false) }),
});

const blogs = defineCollection({
  loader: glob({ base: './src/content/blogs', pattern: '**/*.md' }),
  schema: story.extend({ date: z.coerce.date().nullish() }),
});

export const collections = { blogs, projects, sitePages };
