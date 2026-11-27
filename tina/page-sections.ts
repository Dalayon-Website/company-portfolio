import type { Collection, Template, TinaField } from 'tinacms';
import { getHeroImagePosition } from '../src/lib/page-sections';
import { sectionLayoutControls } from '../src/lib/section-layout';
import { isExternalSiteLink, isInternalSiteLink } from '../src/lib/site-links';
import { LinkDestination } from './link-destination';
import { colorField, paletteOptions } from './site-settings';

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

export function layoutField(include: (name: string) => boolean) {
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
  } satisfies TinaField;
}

function buttonDestination(name: string, label: string, description: string): TinaField {
  return {
    type: 'string', name, label, description,
    ui: {
      component: LinkDestination,
      validate: (value: unknown) => {
        const href = typeof value === 'string' ? value.trim() : '';
        if (href && !isInternalSiteLink(href) && !isExternalSiteLink(href)) {
          return 'Use a site path such as /work/ or a full HTTPS address.';
        }
      },
    },
  };
}

const mediaOverlayOpacity: TinaField = {
  type: 'number', name: 'opacity', label: 'Overlay opacity (%)',
  description: 'Use a value from 0 to 100. The default is 45%.',
  ui: {
    format: (value) => value ?? 45,
    validate: (value: unknown) => {
      if (value != null && (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100)) {
        return 'Enter a number from 0 to 100.';
      }
    },
  },
};

const mediaGradientDirection: TinaField = {
  type: 'string', name: 'direction', label: 'Gradient direction',
  options: [
    { value: 'up', label: 'Strongest at bottom' },
    { value: 'down', label: 'Strongest at top' },
  ],
  ui: { format: (value) => value || 'up' },
};

const heroLayout = layoutField((name) => name !== 'mediaWidth');
const hero: Template = {
  name: 'hero',
  label: 'Hero',
  fields: [
    { type: 'string', name: 'eyebrow', label: 'Text above heading' },
    { type: 'string', name: 'heading', label: 'Heading', required: true },
    { type: 'string', name: 'body', label: 'Introduction', ui: { component: 'textarea' } },
    { type: 'string', name: 'supportingText', label: 'Supporting text', ui: { component: 'textarea' } },
    { type: 'string', name: 'buttonLabel', label: 'Primary button label', description: 'Leave blank to hide the primary button.' },
    buttonDestination('primaryHref', 'Primary button destination', 'Defaults to Work when left blank. Choose a published page or enter a site path or HTTPS address.'),
    buttonStyleField,
    {
      type: 'object', name: 'buttons', label: 'Buttons',
      fields: [
        { type: 'string', name: 'secondaryLabel', label: 'Secondary button label' },
        buttonDestination('secondaryHref', 'Secondary button destination', 'The secondary button needs a label and a published page or HTTPS destination.'),
      ],
    },
    {
      type: 'object', name: 'media', label: 'Image',
      fields: [
        { type: 'image', name: 'image', label: 'Desktop image' },
        { type: 'image', name: 'mobileImage', label: 'Mobile image', description: 'Optional. Uses the desktop image when left blank.' },
        { type: 'string', name: 'alt', label: 'Alt text', description: 'Describe a meaningful image. Leave blank for a decorative image.' },
        {
          type: 'string', name: 'ratio', label: 'Image shape',
          options: [
            { value: 'landscape', label: 'Landscape (4:3)' },
            { value: 'wide', label: 'Wide (16:9)' },
            { value: 'square', label: 'Square (1:1)' },
            { value: 'portrait', label: 'Portrait (4:5)' },
          ],
          ui: { format: (value) => value || 'landscape' },
        },
      ],
    },
    {
      ...heroLayout,
      fields: [
        {
          type: 'string', name: 'imagePosition', label: 'Image layout',
          description: 'Banner uses the image behind the text. Add an image to preview the banner.',
          options: [
            { value: 'banner', label: 'Banner (behind text)' },
            { value: 'stacked', label: 'Below text' },
            { value: 'right', label: 'Right of text on desktop' },
            { value: 'left', label: 'Left of text on desktop' },
          ],
          ui: { format: getHeroImagePosition },
        },
        {
          type: 'string', name: 'alignment', label: 'Text alignment',
          options: [{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }],
          ui: { format: (value) => value || 'left' },
        },
        {
          type: 'string', name: 'minimumHeight', label: 'Minimum height',
          description: 'Auto follows the content. The other sizes give the banner a minimum and let longer content expand it.',
          options: [
            { value: 'auto', label: 'Auto' },
            { value: 'short', label: 'Short' },
            { value: 'medium', label: 'Medium' },
            { value: 'tall', label: 'Tall' },
            { value: 'full', label: 'Full screen' },
          ],
          ui: { format: (value) => value || 'auto' },
        },
        {
          type: 'string', name: 'horizontalPosition', label: 'Horizontal position',
          options: [{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }, { value: 'right', label: 'Right' }],
          ui: { format: (value) => value || 'left' },
        },
        {
          type: 'string', name: 'verticalPosition', label: 'Vertical position',
          options: [{ value: 'top', label: 'Top' }, { value: 'center', label: 'Center' }, { value: 'bottom', label: 'Bottom' }],
          ui: { format: (value) => value || 'center' },
        },
        ...heroLayout.fields,
      ],
    },
    {
      type: 'object', name: 'colors', label: 'Colors',
      fields: [
        { type: 'string', name: 'background', label: 'Background palette color', options: [{ value: 'default', label: 'Use global default' }, ...paletteOptions] },
        colorField('customBackground', 'Custom background color'),
        { type: 'string', name: 'text', label: 'Text palette color', options: [{ value: 'default', label: 'Use global default' }, ...paletteOptions] },
        colorField('customText', 'Custom text color'),
        {
          type: 'object', name: 'overlay', label: 'Media overlay',
          description: 'Tint the banner image so the text and buttons are easier to read.',
          fields: [
            {
              type: 'string', name: 'mode', label: 'Overlay style',
              options: [{ value: 'off', label: 'Off' }, { value: 'solid', label: 'Solid' }, { value: 'gradient', label: 'Gradient' }],
              ui: { format: (value) => value || 'off' },
            },
            colorField('color', 'Overlay color'),
            mediaOverlayOpacity,
            mediaGradientDirection,
          ],
        },
      ],
    },
    hiddenField,
  ],
};

const slideshowLayout = layoutField((name) => ['sectionWidth', 'topSpacing', 'bottomSpacing'].includes(name));
const slideshow: Template = {
  name: 'slideshow',
  label: 'Slideshow',
  ui: { defaultItem: { slides: [{}] } },
  fields: [
    {
      type: 'object', name: 'slides', label: 'Slides', list: true,
      ui: { itemProps: (item) => ({ label: item?.heading?.trim() || item?.alt?.trim() || 'Slide' }) },
      fields: [
        { type: 'image', name: 'image', label: 'Desktop image' },
        { type: 'image', name: 'mobileImage', label: 'Mobile image', description: 'Optional. Uses the desktop image when left blank.' },
        { type: 'string', name: 'alt', label: 'Alt text', description: 'Describe a meaningful image. Leave blank for a decorative image.' },
        { type: 'string', name: 'heading', label: 'Heading' },
        { type: 'string', name: 'text', label: 'Text', ui: { component: 'textarea' } },
        { type: 'string', name: 'buttonLabel', label: 'Button label' },
        buttonDestination('href', 'Button destination', 'Choose a published page or enter a site path or HTTPS address.'),
        {
          type: 'boolean', name: 'linkSlide', label: 'Make slide clickable',
          description: 'Use the button destination for the whole slide. The button label can be left blank.',
        },
        {
          type: 'object', name: 'position', label: 'Text position',
          fields: [
            {
              type: 'string', name: 'horizontal', label: 'Horizontal position',
              options: [{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }, { value: 'right', label: 'Right' }],
              ui: { format: (value) => value || 'left' },
            },
            {
              type: 'string', name: 'vertical', label: 'Vertical position',
              options: [{ value: 'top', label: 'Top' }, { value: 'middle', label: 'Middle' }, { value: 'bottom', label: 'Bottom' }],
              ui: { format: (value) => value || 'bottom' },
            },
          ],
        },
        {
          type: 'object', name: 'overlay', label: 'Media overlay',
          fields: [
            {
              type: 'string', name: 'mode', label: 'Overlay style',
              options: [
                { value: 'default', label: 'Default gradient' },
                { value: 'off', label: 'Off' },
                { value: 'solid', label: 'Solid' },
                { value: 'gradient', label: 'Gradient' },
              ],
              ui: { format: (value) => value || 'default' },
            },
            colorField('color', 'Overlay color'),
            mediaOverlayOpacity,
            mediaGradientDirection,
          ],
        },
        hiddenField,
      ],
    },
    {
      ...slideshowLayout, label: 'Layout',
      fields: [
        {
          type: 'string', name: 'slideHeight', label: 'Slide height',
          description: 'Size each slide to its own image or use the first visible image to set a shared height.',
          options: [
            { value: 'adapt', label: 'Adapt to image' },
            { value: 'adapt-first', label: 'Adapt to first slide image' },
            { value: 'short', label: 'Short' },
            { value: 'medium', label: 'Medium' },
            { value: 'tall', label: 'Tall' },
          ],
          ui: { format: (value) => value || 'medium' },
        },
        {
          type: 'string', name: 'contentPosition', label: 'Content placement',
          options: [{ value: 'overlay', label: 'Over the image' }, { value: 'below', label: 'Below the image' }],
          ui: { format: (value) => value || 'overlay' },
        },
        ...slideshowLayout.fields.map((field) => {
          if (field.name === 'sectionWidth') {
            return { ...field, options: [...field.options, { value: 'edge', label: 'Edge to edge' }] };
          }
          return {
            ...field,
            options: field.options.filter(({ value }) => value !== 'default'),
            ui: { format: (value?: string | null) => !value || value === 'default' ? 'none' : value },
          };
        }),
      ],
    },
    {
      type: 'object', name: 'playback', label: 'Playback',
      fields: [
        {
          type: 'string', name: 'navigation', label: 'Navigation',
          options: [
            { value: 'both', label: 'Arrows and dots' },
            { value: 'arrows', label: 'Arrows' },
            { value: 'dots', label: 'Dots' },
            { value: 'none', label: 'None' },
          ],
          ui: { format: (value) => value || 'both' },
        },
        { type: 'boolean', name: 'autoRotate', label: 'Auto-rotate slides' },
        {
          type: 'string', name: 'interval', label: 'Time per slide',
          options: [3, 4, 5, 6, 8, 10].map((seconds) => ({ value: String(seconds), label: seconds + ' seconds' })),
          ui: { format: (value) => value || '5' },
        },
      ],
    },
    hiddenField,
  ],
};

export const sectionsField = {
  type: 'object',
  name: 'sections',
  label: 'Sections',
  list: true,
  templates: [hero, slideshow, ...([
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
        if (name === 'buttonTextSize') return false;
        return name !== 'mediaWidth' || template.name === 'image' || template.name === 'gallery';
      }),
      hiddenField,
    ],
  }))],
} satisfies NonNullable<Collection['fields']>[number];

function listingSection(name: string, label: string, heading: string): Template {
  return {
    name,
    label,
    ui: { defaultItem: { heading } },
    fields: [
      { type: 'string', name: 'heading', label: 'Heading', required: true },
      { type: 'string', name: 'body', label: 'Introduction', ui: { component: 'textarea' } },
      layoutField((name) => name !== 'mediaWidth' && name !== 'buttonTextSize'),
      hiddenField,
    ],
  };
}

export const sitePageSectionsField = {
  ...sectionsField,
  templates: [
    listingSection('listing', 'Project listing', 'Work'),
    listingSection('posts', 'Blog listing', 'Blog'),
    ...sectionsField.templates,
  ],
} satisfies TinaField;

export function storySectionsField(label: string): TinaField {
  return {
    ...sectionsField,
    templates: [
      {
        name: 'story',
        label,
        fields: [layoutField((name) => ['sectionWidth', 'headingSize', 'textSize', 'topSpacing', 'bottomSpacing'].includes(name)), hiddenField],
      },
      ...sectionsField.templates,
    ],
    ui: {
      validate: (value: unknown) => Array.isArray(value) && value.filter((section) => section?._template === 'story').length > 1
        ? 'Keep one ' + label + ' section.'
        : undefined,
    },
  };
}

