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

const sectionLayout = z.object({
  sectionWidth: z.string().nullish(),
  headingSize: z.string().nullish(),
  textSize: z.string().nullish(),
  buttonTextSize: z.string().nullish(),
  topSpacing: z.string().nullish(),
  bottomSpacing: z.string().nullish(),
  contentGap: z.string().nullish(),
  mediaWidth: z.string().nullish(),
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
  email: z.string().nullish(),
  buttonHref: z.string().nullish(),
  ...photo.shape,
  photos: z.array(photo.nullable()).nullish(),
});

const projectSection = z.union([
  pageSection,
  z.object({ _template: z.literal('story'), layout: sectionLayout.nullish(), hidden: z.boolean().nullish() }),
]);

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
    sections: z.array(pageSection).default([]),
  }),
});

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string().min(1),
    hideTitle: z.boolean().nullish(),
    summary: z.string().min(1),
    cover: z.string().optional(),
    coverAlt: z.string().optional(),
    featured: z.boolean().default(false),
    draft: z.boolean().default(true),
    sections: z.array(projectSection).nullish(),
  }),
});

export const collections = { projects, sitePages };
