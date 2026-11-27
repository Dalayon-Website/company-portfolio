import type { Collection, Template, TinaField } from 'tinacms';
import { sectionLayoutControls } from '../src/lib/section-layout';
import { isExternalSiteLink, isInternalSiteLink } from '../src/lib/site-links';

export const hiddenField: TinaField = { type: 'boolean', name: 'hidden', label: 'Hide on site' };

const photoFields = [
  { type: 'image', name: 'image', label: 'Image', required: true },
  { type: 'string', name: 'alt', label: 'Alt text', description: 'Describe meaningful images for people using screen readers.' },
  { type: 'string', name: 'caption', label: 'Caption' },
] satisfies TinaField[];

const buttonStyleField: TinaField = {
  type: 'string',
  name: 'buttonStyle',
  label: 'Button style',
  description: 'Edit the appearance of these styles in Global Settings.',
  options: [
    { value: 'primary', label: 'Primary (default)' },
    { value: 'secondary', label: 'Secondary' },
  ],
  ui: { format: (value) => value || 'primary' },
};

export function layoutField(include: (name: string) => boolean): TinaField {
  return {
    type: 'object',
    name: 'layout',
    label: 'Layout & typography',
    fields: Object.entries(sectionLayoutControls).filter(([name]) => include(name)).map(([name, control]) => ({
      type: 'string',
      name,
      label: control.label,
      options: [
        {
          value: 'default',
          label: ['sectionWidth', 'headingSize', 'textSize'].includes(name) ? 'Use global default' : 'Default',
        },
        ...control.choices.map(([value, label]) => ({ value, label })),
      ],
      ui: { format: (value) => value || 'default' },
    })),
  };
}

export const sectionsField = {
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
        buttonStyleField,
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
          fields: [...photoFields, hiddenField],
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
        buttonStyleField,
      ],
    },
  ] satisfies Template[]).map((template): Template => ({
    ...template,
    fields: [
      ...template.fields,
      { type: 'string', name: 'eyebrow', label: 'Text above heading' },
      { type: 'string', name: 'supportingText', label: 'Supporting text', ui: { component: 'textarea' } },
      layoutField((name) => {
        if (name === 'buttonTextSize') return template.name === 'hero';
        return name !== 'mediaWidth' || template.name === 'image' || template.name === 'gallery';
      }),
      hiddenField,
    ],
  })),
} satisfies NonNullable<Collection['fields']>[number];

export const workSectionsField = {
  ...sectionsField,
  templates: [
    {
      name: 'listing',
      label: 'Project listing',
      ui: { defaultItem: { heading: 'Work' } },
      fields: [
        { type: 'string', name: 'heading', label: 'Heading', required: true },
        { type: 'string', name: 'body', label: 'Introduction', ui: { component: 'textarea' } },
        layoutField((name) => name !== 'mediaWidth' && name !== 'buttonTextSize'),
        hiddenField,
      ],
    },
    ...sectionsField.templates,
  ],
} satisfies TinaField;

export const projectSectionsField = {
  ...sectionsField,
  templates: [
    {
      name: 'story',
      label: 'Case study story',
      fields: [layoutField((name) => ['sectionWidth', 'headingSize', 'textSize', 'topSpacing', 'bottomSpacing'].includes(name)), hiddenField],
    },
    ...sectionsField.templates,
  ],
  ui: {
    validate: (value: unknown) => Array.isArray(value) && value.filter((section) => section?._template === 'story').length > 1
      ? 'Keep one Case study story section.'
      : undefined,
  },
} satisfies TinaField;

