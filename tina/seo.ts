import type { TinaField } from 'tinacms';

function seoFields(defaults: boolean): TinaField[] {
  return [
    {
      type: 'string',
      name: 'description',
      label: defaults ? 'Default meta description' : 'Meta description',
      description: defaults ? 'Used when a page has no description of its own.' : 'Leave blank to use the article summary or the site default.',
      ui: { component: 'textarea' },
    },
    {
      type: 'image',
      name: 'image',
      label: defaults ? 'Default social sharing image' : 'Social sharing image',
      description: defaults ? 'Used for shared links when a page has no image of its own.' : 'Leave blank to use the article cover or the site default.',
    },
  ];
}

export const globalSeoField: TinaField = {
  type: 'object', name: 'seo', label: 'SEO', fields: seoFields(true),
};

export const pageSeoField = {
  type: 'object', name: 'seo', label: 'SEO', fields: [
    {
      type: 'string',
      name: 'title',
      label: 'SEO title',
      description: 'Used in the browser tab and suggested to search engines. Leave blank to use the page title.',
    },
    ...seoFields(false),
  ],
} satisfies TinaField;
