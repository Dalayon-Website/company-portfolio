import type { Collection, Template, TinaField } from 'tinacms';
import { getHeroImagePosition } from '../src/lib/page-sections';
import { copyText } from '../src/lib/rich-copy';
import { sectionLayoutControls, sectionPaddingControls, sectionPaddingNames, sectionPaddingPresets } from '../src/lib/section-layout';
import { isExternalSiteLink, isInternalSiteLink } from '../src/lib/site-links';
import { LinkDestination } from './link-destination';
import { copyDefault, richCopyField } from './rich-copy';
import { colorField, paletteOptions } from './site-settings';

export const hiddenField: TinaField = { type: 'boolean', name: 'hidden', label: 'Hide on site' };

const photoFields = [
  { type: 'image', name: 'image', label: 'Image', required: true },
  { type: 'string', name: 'alt', label: 'Alt text', description: 'Describe meaningful images for people using screen readers.' },
  richCopyField('caption', 'Caption', 'inline'),
] satisfies TinaField[];

const sectionHeading = {
  ...richCopyField('heading', 'Heading', 'heading'), required: true,
  ui: { validate: (value: unknown) => copyText(value) ? undefined : 'Enter a heading.' },
};
const eyebrowField = richCopyField('eyebrow', 'Text above heading', 'heading');
const supportingTextField = richCopyField('supportingText', 'Supporting text');

const buttonStyleField: TinaField = {
  type: 'string',
  name: 'buttonStyle',
  label: 'Style',
  description: 'Edit the appearance of these styles in Global Settings.',
  options: [
    { value: 'primary', label: 'Primary (default)' },
    { value: 'secondary', label: 'Secondary' },
  ],
  ui: { format: (value) => value || 'primary' },
};

export function layoutField(include: (name: string) => boolean, paddingDefault: 'default' | 'none' = 'default') {
  return {
    type: 'object',
    name: 'layout',
    label: 'Layout',
    fields: [
      ...Object.entries(sectionLayoutControls).filter(([name]) => include(name)).map(([name, control]): TinaField => ({
        type: 'string',
        name,
        label: name === 'sectionWidth' ? 'Width' : control.label,
        options: [
          {
            value: 'default',
            label: name === 'sectionWidth' ? 'Page' : ['headingSize', 'textSize'].includes(name) ? 'Use global default' : 'Default',
          },
          ...control.choices.map(([value, label]) => ({ value, label })),
        ],
        ui: { format: (value) => value || 'default' },
      })),
      ...sectionPaddingNames.flatMap((name): TinaField[] => {
        const { label, desktop } = sectionPaddingControls[name];
        if (!include(desktop)) return [];
        const mobile = name !== desktop;
        const fallback = mobile ? 'default' : paddingDefault;
        return [
          {
            type: 'string', name, label,
            options: [
              ...(fallback === 'default' ? [{ value: 'default', label: mobile ? 'Same as desktop' : 'Default' }] : []),
              ...sectionPaddingPresets.map(([value, label]) => ({ value, label })),
              { value: 'custom', label: 'Custom' },
            ],
            ui: { format: (value) => !value || value === 'default' ? fallback : value },
          },
          { type: 'number', name: name + 'Pixels', label: label + ' padding' },
        ];
      }),
    ],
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
    eyebrowField,
    sectionHeading,
    richCopyField('body', 'Text'),
    supportingTextField,
    { type: 'string', name: 'buttonLabel', label: 'Primary button label', description: 'Leave blank to hide the primary button.' },
    buttonDestination('primaryHref', 'Primary button link', 'Defaults to Work when left blank. Choose a published page or enter a site path or HTTPS address.'),
    buttonStyleField,
    {
      type: 'object', name: 'buttons', label: 'Buttons',
      fields: [
        { type: 'string', name: 'secondaryLabel', label: 'Secondary button label' },
        buttonDestination('secondaryHref', 'Secondary button link', 'The secondary button needs a label and a published page or HTTPS destination.'),
      ],
    },
    {
      type: 'object', name: 'media', label: 'Media 1',
      fields: [
        { type: 'image', name: 'image', label: 'Image' },
        { type: 'image', name: 'mobileImage', label: 'Image', description: 'Optional. Uses the desktop image when left blank.' },
        { type: 'string', name: 'alt', label: 'Alt text', description: 'Describe a meaningful image. Leave blank for a decorative image.' },
        {
          type: 'string', name: 'ratio', label: 'Aspect ratio',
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
          type: 'string', name: 'imagePosition', label: 'Media position',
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
          type: 'string', name: 'alignment', label: 'Alignment',
          options: [{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }],
          ui: { format: (value) => value || 'left' },
        },
        {
          type: 'string', name: 'minimumHeight', label: 'Height',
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
          type: 'string', name: 'horizontalPosition', label: 'Alignment',
          options: [{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }, { value: 'right', label: 'Right' }],
          ui: { format: (value) => value || 'left' },
        },
        {
          type: 'string', name: 'verticalPosition', label: 'Position',
          options: [{ value: 'top', label: 'Top' }, { value: 'center', label: 'Center' }, { value: 'bottom', label: 'Bottom' }],
          ui: { format: (value) => value || 'center' },
        },
        ...heroLayout.fields,
      ],
    },
    {
      type: 'object', name: 'colors', label: 'Appearance',
      fields: [
        { type: 'string', name: 'background', label: 'Background color', options: [{ value: 'default', label: 'Use global default' }, ...paletteOptions] },
        colorField('customBackground', 'Custom background color'),
        { type: 'string', name: 'text', label: 'Text color', options: [{ value: 'default', label: 'Use global default' }, ...paletteOptions] },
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

const slideshowLayout = layoutField((name) => ['sectionWidth', 'topSpacing', 'bottomSpacing'].includes(name), 'none');
const slideTypography = layoutField((name) => ['headingSize', 'textSize', 'buttonTextSize'].includes(name));
const slideshow: Template = {
  name: 'slideshow',
  label: 'Slideshow',
  ui: { defaultItem: { slides: [{}] } },
  fields: [
    {
      type: 'object', name: 'slides', label: 'Slides', list: true,
      ui: { itemProps: (item) => ({ label: copyText(item?.heading) || item?.alt?.trim() || 'Slide' }) },
      fields: [
        { type: 'image', name: 'image', label: 'Image' },
        { type: 'image', name: 'mobileImage', label: 'Mobile image', description: 'Optional. Uses the desktop image when left blank.' },
        { type: 'string', name: 'alt', label: 'Alt text', description: 'Describe a meaningful image. Leave blank for a decorative image.' },
        richCopyField('heading', 'Heading', 'heading'),
        richCopyField('text', 'Text'),
        { type: 'string', name: 'buttonLabel', label: 'Label' },
        buttonDestination('href', 'Link', 'Choose a published page or enter a site path or HTTPS address.'),
        {
          type: 'boolean', name: 'linkSlide', label: 'Make slide clickable',
          description: 'Use the button link for the whole slide. The button label can be left blank.',
        },
        { ...slideTypography, name: 'typography', label: 'Typography' },
        {
          type: 'object', name: 'colors', label: 'Appearance',
          description: 'Leave a color unset to use its default.',
          fields: [
            colorField('heading', 'Heading color'),
            colorField('text', 'Text color'),
            colorField('buttonBackground', 'Background'),
            colorField('buttonText', 'Text'),
            colorField('buttonBorder', 'Borders'),
            colorField('buttonHoverBackground', 'Hover background'),
            colorField('buttonHoverText', 'Hover text'),
            colorField('buttonHoverBorder', 'Hover border'),
          ],
        },
        {
          type: 'object', name: 'position', label: 'Layout',
          description: 'Positions the heading, text, and button when content is placed over the image.',
          fields: [
            {
              type: 'string', name: 'horizontal', label: 'Alignment',
              options: [{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }, { value: 'right', label: 'Right' }],
              ui: { format: (value) => value || 'left' },
            },
            {
              type: 'string', name: 'vertical', label: 'Position',
              options: [{ value: 'top', label: 'Top' }, { value: 'middle', label: 'Center' }, { value: 'bottom', label: 'Bottom' }],
              ui: { format: (value) => value || 'bottom' },
            },
          ],
        },
        {
          type: 'object', name: 'overlay', label: 'Media overlay',
          description: 'Tints the image when slide content is placed over it.',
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
        ...slideshowLayout.fields.map((field) => field.name === 'sectionWidth' && field.type === 'string'
          ? { ...field, options: [...(field.options ?? []), { value: 'edge', label: 'Full' }] } : field),
        {
          type: 'string', name: 'slideHeight', label: 'Media height',
          description: 'Size each slide to its own image or use the first visible image to set a shared height.',
          options: [
            { value: 'adapt', label: 'Adapt to image' },
            { value: 'adapt-first', label: 'Adapt to first slide image' },
            { value: 'short', label: 'Small' },
            { value: 'medium', label: 'Medium' },
            { value: 'tall', label: 'Large' },
          ],
          ui: { format: (value) => value || 'medium' },
        },
        {
          type: 'string', name: 'contentPosition', label: 'Content position',
          options: [{ value: 'overlay', label: 'On media' }, { value: 'below', label: 'Below media' }],
          ui: { format: (value) => value || 'overlay' },
        },
      ],
    },
    {
      type: 'object', name: 'playback', label: 'Navigation',
      fields: [
        {
          type: 'string', name: 'navigation', label: 'Navigation controls',
          options: [
            { value: 'both', label: 'Arrows and dots' },
            { value: 'arrows', label: 'Arrows' },
            { value: 'dots', label: 'Dots' },
            { value: 'arrows-counter', label: 'Arrows and counter' },
            { value: 'counter', label: 'Counter' },
            { value: 'none', label: 'None' },
          ],
          ui: { format: (value) => value || 'both' },
        },
        { type: 'boolean', name: 'autoRotate', label: 'Auto-rotate slides' },
        {
          type: 'string', name: 'interval', label: 'Speed',
          options: [3, 4, 5, 6, 8, 10].map((seconds) => ({ value: String(seconds), label: seconds + ' seconds' })),
          ui: { format: (value) => value || '5' },
        },
        {
          type: 'boolean', name: 'hidePlayPause', label: 'Hide Play/Pause button',
          description: 'Keeps slides rotating without showing the playback button.',
        },
        {
          type: 'string', name: 'controlsPosition', label: 'Controls placement',
          options: [{ value: 'overlay', label: 'Over the image' }, { value: 'below', label: 'Below the slide' }],
          ui: { format: (value) => value || 'overlay' },
        },
        {
          type: 'string', name: 'arrowVisibility', label: 'Arrow visibility',
          options: [{ value: 'auto', label: 'On hover or focus' }, { value: 'always', label: 'Always visible' }],
          description: 'On touch screens, arrows show when dots are off.',
          ui: { format: (value) => value || 'auto' },
        },
        {
          type: 'boolean', name: 'draggable', label: 'Allow drag and swipe',
          ui: { format: (value) => value !== false },
        },
        {
          type: 'boolean', name: 'loop', label: 'Loop slides',
          ui: { format: (value) => value !== false },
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
        sectionHeading,
        richCopyField('body', 'Text'),
      ],
    },
    {
      name: 'capabilities',
      label: 'Capabilities',
      fields: [
        sectionHeading,
        richCopyField('body', 'Text'),
      ],
    },
    {
      name: 'contact',
      label: 'Contact',
      fields: [
        sectionHeading,
        richCopyField('body', 'Text'),
        { type: 'string', name: 'email', label: 'Email address' },
      ],
    },
    {
      name: 'text',
      label: 'Text',
      fields: [
        sectionHeading,
        richCopyField('body', 'Text'),
      ],
    },
    {
      name: 'image',
      label: 'Image',
      fields: [
        sectionHeading,
        richCopyField('body', 'Text'),
        ...photoFields,
      ],
    },
    {
      name: 'gallery',
      label: 'Gallery',
      fields: [
        sectionHeading,
        richCopyField('body', 'Text'),
        {
          type: 'object',
          name: 'photos',
          label: 'Images',
          list: true,
          fields: [...photoFields, hiddenField],
          ui: { itemProps: (photo) => ({ label: copyText(photo?.caption) || photo?.alt || 'Image' }) },
        },
      ],
    },
    {
      name: 'cta',
      label: 'Call to Action',
      fields: [
        sectionHeading,
        richCopyField('body', 'Text'),
        {
          type: 'string',
          name: 'buttonLabel',
          label: 'Label',
          ui: { validate: (value: unknown) => typeof value === 'string' && value.trim() ? undefined : 'Enter a button label.' },
        },
        {
          type: 'string',
          name: 'buttonHref',
          label: 'Link',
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
      eyebrowField,
      supportingTextField,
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
    ui: { defaultItem: { heading: copyDefault(heading) } },
    fields: [
      sectionHeading,
      richCopyField('body', 'Text'),
      layoutField((name) => name !== 'mediaWidth' && name !== 'buttonTextSize'),
      hiddenField,
    ],
  };
}

export const sitePageSectionsField = {
  ...sectionsField,
  templates: [
    listingSection('listing', 'Project listing', 'Work'),
    listingSection('posts', 'Blog posts', 'Blog'),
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

