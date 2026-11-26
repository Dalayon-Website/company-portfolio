import { defineConfig, type Collection, type Template, type TinaField } from 'tinacms';
import { sectionLayoutControls } from '../src/lib/section-layout';
import { makeSitePageSlug } from '../src/lib/site-page-slug';
import { isExternalSiteLink, isInternalSiteLink } from '../src/lib/site-links';
import { settingsCollection } from './site-settings';

const photoFields = [
  { type: 'image', name: 'image', label: 'Image', required: true },
  { type: 'string', name: 'alt', label: 'Alt text', description: 'Describe meaningful images for people using screen readers.' },
  { type: 'string', name: 'caption', label: 'Caption' },
] satisfies TinaField[];

const sectionsField = {
  type: 'object',
  name: 'sections',
  label: 'Sections',
  list: true,
  templates: ([
    {
      name: 'hero',
      label: 'Hero',
      fields: [
        { type: 'string', name: 'heading', label: 'Heading', required: true },
        { type: 'string', name: 'body', label: 'Introduction', ui: { component: 'textarea' } },
        { type: 'string', name: 'buttonLabel', label: 'View work button label' },
      ],
    },
    {
      name: 'work',
      label: 'Featured work',
      fields: [
        { type: 'string', name: 'heading', label: 'Heading', required: true },
        { type: 'string', name: 'body', label: 'Introduction', ui: { component: 'textarea' } },
      ],
    },
    {
      name: 'capabilities',
      label: 'Capabilities',
      fields: [
        { type: 'string', name: 'heading', label: 'Heading', required: true },
        { type: 'string', name: 'body', label: 'Description', ui: { component: 'textarea' } },
      ],
    },
    {
      name: 'contact',
      label: 'Contact',
      fields: [
        { type: 'string', name: 'heading', label: 'Heading', required: true },
        { type: 'string', name: 'body', label: 'Introduction', ui: { component: 'textarea' } },
        { type: 'string', name: 'email', label: 'Inquiry email' },
      ],
    },
    {
      name: 'text',
      label: 'Text',
      fields: [
        { type: 'string', name: 'heading', label: 'Heading', required: true },
        { type: 'string', name: 'body', label: 'Text', ui: { component: 'textarea' } },
      ],
    },
    {
      name: 'image',
      label: 'Image',
      fields: [
        { type: 'string', name: 'heading', label: 'Heading', required: true },
        { type: 'string', name: 'body', label: 'Introduction', ui: { component: 'textarea' } },
        ...photoFields,
      ],
    },
    {
      name: 'gallery',
      label: 'Gallery',
      fields: [
        { type: 'string', name: 'heading', label: 'Heading', required: true },
        { type: 'string', name: 'body', label: 'Introduction', ui: { component: 'textarea' } },
        {
          type: 'object',
          name: 'photos',
          label: 'Images',
          list: true,
          fields: photoFields,
          ui: { itemProps: (photo) => ({ label: photo?.caption || photo?.alt || 'Image' }) },
        },
      ],
    },
    {
      name: 'cta',
      label: 'Call to Action',
      fields: [
        { type: 'string', name: 'heading', label: 'Heading', required: true },
        { type: 'string', name: 'body', label: 'Text', ui: { component: 'textarea' } },
        {
          type: 'string',
          name: 'buttonLabel',
          label: 'Button label',
          ui: { validate: (value: unknown) => typeof value === 'string' && value.trim() ? undefined : 'Enter a button label.' },
        },
        {
          type: 'string',
          name: 'buttonHref',
          label: 'Button destination',
          description: 'Enter a site path such as /work/ or a full HTTPS URL.',
          required: true,
          ui: {
            validate: (value: unknown) => {
              const href = typeof value === 'string' ? value.trim() : '';
              if (!isInternalSiteLink(href) && !isExternalSiteLink(href)) {
                return 'Use a site path such as /work/ or an https:// address.';
              }
            },
          },
        },
      ],
    },
  ] satisfies Template[]).map((template): Template => ({
    ...template,
    fields: [
      ...template.fields,
      { type: 'string', name: 'eyebrow', label: 'Text above heading' },
      { type: 'string', name: 'supportingText', label: 'Supporting text', ui: { component: 'textarea' } },
      {
        type: 'object',
        name: 'layout',
        label: 'Layout & typography',
        fields: Object.entries(sectionLayoutControls)
          .filter(([name]) => {
            if (name === 'buttonTextSize') return template.name === 'hero';
            return name !== 'mediaWidth'
              || template.name === 'image'
              || template.name === 'gallery';
          })
          .map(([name, control]) => ({
            type: 'string',
            name,
            label: name === 'mediaWidth' && template.name === 'gallery' ? 'Gallery width' : control.label,
            options: [
              { value: 'default', label: 'Default' },
              ...control.choices.map(([value, label]) => ({ value, label })),
            ],
          })),
      },
    ],
  })),
} satisfies NonNullable<Collection['fields']>[number];

const homepage: Collection = {
  name: 'page',
  label: 'Homepage',
  path: 'src/content/pages',
  format: 'json',
  ui: {
    router: () => '/_cms/home',
    allowedActions: { create: false, delete: false },
  },
  fields: [
    { type: 'string', name: 'title', label: 'Browser tab title', isTitle: true, required: true },
    sectionsField,
  ],
};

const pages: Collection = {
  name: 'sitePage',
  label: 'Pages',
  path: 'src/content/site-pages',
  format: 'json',
  ui: {
    router: ({ document }) => '/_cms/pages/' + document._sys.filename,
    allowedActions: { createFolder: false, createNestedFolder: false },
    filename: {
      description: 'The URL path. For example, about opens at /about/.',
      slugify: ({ title }) => makeSitePageSlug(typeof title === 'string' ? title : ''),
      parse: makeSitePageSlug,
    },
  },
  defaultItem: () => ({ draft: true, showInNavigation: false }),
  fields: [
    { type: 'string', name: 'title', label: 'Page title', isTitle: true, required: true },
    { type: 'boolean', name: 'draft', label: 'Draft', description: 'Keep this on until the page is ready to publish.' },
    { type: 'boolean', name: 'showInNavigation', label: 'Show in main navigation' },
    sectionsField,
  ],
};

const projects: Collection = {
  name: 'project',
  label: 'Case studies',
  path: 'src/content/projects',
  format: 'md',
  ui: { router: ({ document }) => '/_cms/work/' + document._sys.relativePath.replace(/\.md$/, '') },
  defaultItem: () => ({ draft: true }),
  fields: [
    { type: 'string', name: 'title', label: 'Project title', isTitle: true, required: true },
    { type: 'string', name: 'summary', label: 'Summary', required: true, ui: { component: 'textarea' } },
    { type: 'image', name: 'cover', label: 'Cover image' },
    { type: 'string', name: 'coverAlt', label: 'Cover image description' },
    { type: 'boolean', name: 'featured', label: 'Show under Featured work' },
    { type: 'boolean', name: 'draft', label: 'Draft' },
    { type: 'rich-text', name: 'body', label: 'Case study', isBody: true },
  ],
};

export default defineConfig({
  branch: 'main',
  build: { publicFolder: '.tina-local', outputFolder: 'admin' },
  media: { tina: { publicFolder: 'public', mediaRoot: 'uploads' } },
  schema: { collections: [homepage, pages, projects, settingsCollection] },
});
