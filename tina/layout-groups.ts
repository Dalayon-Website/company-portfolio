import type { Collection, Template, TinaField } from 'tinacms';
import { isExternalSiteLink, isInquiryEmail, isInternalSiteLink } from '../src/lib/site-links';
import { LinkDestination } from './link-destination';
import { hiddenField, layoutField } from './page-sections';
import { colorField, paletteOptions } from './site-settings';

function destinationField(externalOnly = false): TinaField {
  return {
    type: 'string',
    name: 'href',
    label: 'Destination',
    description: externalOnly ? 'Enter a full HTTPS address.' : 'Choose a published page or enter a site path or HTTPS address.',
    ui: {
      ...(externalOnly ? {} : { component: LinkDestination }),
      validate: (value: unknown) => {
        if (typeof value !== 'string' || !value.trim()) return undefined;
        const href = value.trim();
        if (isExternalSiteLink(href) || (!externalOnly && isInternalSiteLink(href))) return undefined;
        return externalOnly ? 'Use an https:// address.' : 'Use a site path such as /work/ or an https:// address.';
      },
    },
  };
}

function linkList(name: string, label: string, description: string, externalOnly = false): TinaField {
  return {
    type: 'object',
    name,
    label,
    description,
    list: true,
    ui: {
      itemProps: (item) => ({ label: item?.label || 'New link' }),
    },
    fields: [
      { type: 'string', name: 'label', label: 'Label', description: 'Enter the text visitors should see.' },
      destinationField(externalOnly),
      hiddenField,
    ],
  };
}

const groupActions = { create: false, delete: false, createFolder: false, createNestedFolder: false };
const layout = () => layoutField((name) => ['textSize', 'topSpacing', 'bottomSpacing'].includes(name));
const headerLayout = layout();

const positions = { left: 'Left', center: 'Center', right: 'Right' };
const announcementIntervals = Object.fromEntries(Array.from({ length: 9 }, (_, index) => {
  const seconds = index + 2;
  return [seconds, seconds + ' seconds'];
}));

function headerChoice(name: string, label: string, choices: Record<string, string>, fallback: string): TinaField {
  return {
    type: 'string', name, label,
    options: Object.entries(choices).map(([value, label]) => ({ value, label })),
    ui: { format: (value) => value || fallback },
  };
}

const headerRowColors: TinaField[] = [
  ...(['background', 'text'] as const).flatMap((role): TinaField[] => {
    const label = role === 'background' ? 'Background' : 'Text and links';
    return [
      { type: 'string', name: role, label: label + ' palette color',
        options: [{ value: 'default', label: 'Use global default' }, ...paletteOptions],
        ui: { format: (value) => value || 'default' } },
      colorField(role === 'background' ? 'customBackground' : 'customText', 'Custom ' + label.toLowerCase() + ' color'),
    ];
  }),
];

const announcements: TinaField = {
  type: 'object',
  name: 'messages',
  label: 'Announcements',
  list: true,
  ui: { itemProps: (item) => ({ label: item?.text?.trim() || 'New announcement' }) },
  fields: [
    { type: 'string', name: 'text', label: 'Message', ui: { component: 'textarea' } },
    destinationField(),
    hiddenField,
  ],
};

export const headerCollection = {
  name: 'headerGroup',
  label: 'Header',
  path: 'src/content/header',
  format: 'json',
  ui: { router: () => '/_cms/header', allowedActions: groupActions },
  fields: [
    {
      type: 'object',
      name: 'sections',
      label: 'Sections',
      list: true,
      templates: [
        {
          name: 'header',
          label: 'Main header',
          fields: [
            { type: 'object', name: 'logo', label: 'Logo', fields: [
              { ...headerChoice('position', 'Desktop position', positions, 'left'),
                description: 'Manage the logo image and sizes in Global Settings → Brand.' },
            ] },
            { type: 'object', name: 'menu', label: 'Menu', fields: [
              headerChoice('position', 'Desktop alignment', positions, 'right'),
              headerChoice('row', 'Desktop row', { top: 'Top row', bottom: 'Second row' }, 'top'),
              headerChoice('mobile', 'Mobile menu', { inline: 'Show links', collapsible: 'Collapsible menu' }, 'inline'),
            ] },
            { ...headerLayout, label: 'Appearance', fields: [
              headerChoice('headerWidth', 'Width', { contained: 'Contained', full: 'Full width' }, 'contained'),
              headerChoice('height', 'Height', { standard: 'Standard', compact: 'Compact' }, 'standard'),
              { type: 'boolean', name: 'sticky', label: 'Sticky header' },
              headerChoice('border', 'Bottom border', { line: 'Show', none: 'Hide' }, 'line'),
              { type: 'boolean', name: 'rowDivider', label: 'Divider between rows' },
              ...headerLayout.fields,
            ] },
            { type: 'object', name: 'colors', label: 'Colors',
              description: 'Custom colors override palette choices. Clear a custom color to use the palette again.',
              fields: [
                ...headerRowColors,
                { type: 'object', name: 'secondRow', label: 'Second row', fields: headerRowColors },
              ] },
            linkList('links', 'Header links', 'Drag to reorder. Published pages opted into navigation are added after these links.'),
            hiddenField,
          ],
        },
        {
          name: 'announcement',
          label: 'Announcement bar',
          fields: [
            announcements,
            { ...headerLayout, label: 'Appearance', fields: [
              headerChoice('headerWidth', 'Width', { contained: 'Contained', full: 'Full width' }, 'contained'),
              { type: 'boolean', name: 'divider', label: 'Bottom divider' },
              ...headerLayout.fields,
            ] },
            { type: 'object', name: 'colors', label: 'Colors', fields: headerRowColors },
            { type: 'object', name: 'rotation', label: 'Display', fields: [
              headerChoice('display', 'Display mode', { slider: 'Slider', grid: 'Grid' }, 'slider'),
              { ...headerChoice('columns', 'Grid columns', { '1': '1 column', '2': '2 columns', '3': '3 columns' }, '3'),
                description: 'The grid stacks in one column on small screens.' },
              { type: 'boolean', name: 'autoRotate', label: 'Automatically rotate announcements',
                description: 'Applies when there are two or more visible announcements.' },
              headerChoice('interval', 'Change announcement every', announcementIntervals, '5'),
              { type: 'boolean', name: 'hideArrows', label: 'Hide navigation arrows',
                description: 'With automatic rotation off, all messages are shown when the arrows are hidden.' },
            ] },
            { type: 'string', name: 'text', label: 'Legacy announcement', ui: { component: 'hidden' } },
            hiddenField,
          ],
        },
      ],
    },
  ],
} satisfies Collection;

const footerHeading: TinaField = { type: 'string', name: 'heading', label: 'Heading' };
const footerText: TinaField = { type: 'string', name: 'text', label: 'Text', ui: { component: 'textarea' } };
const footerLinks = (label: string) => linkList('links', label, 'Drag to reorder. Links to draft or missing pages are hidden.');
const footerEmail: TinaField = {
  type: 'string', name: 'email', label: 'Email address', description: 'Leave blank to use the inquiry email in Global Settings.',
  ui: {
    validate: (value: unknown) => typeof value === 'string' && value.trim() && !isInquiryEmail(value.trim())
      ? 'Enter a valid email address.'
      : undefined,
  },
};

const mainFooterBlocks: Template[] = [
  {
    name: 'brand', label: 'Brand',
    fields: [{ type: 'boolean', name: 'hideLogo', label: 'Use site name in place of logo' }, footerText, hiddenField],
  },
  { name: 'menu', label: 'Link column', fields: [footerHeading, footerLinks('Links'), hiddenField] },
  { name: 'text', label: 'Text', fields: [footerHeading, footerText, hiddenField] },
  {
    name: 'contact', label: 'Contact',
    fields: [footerHeading, footerEmail, { type: 'string', name: 'label', label: 'Link label' }, destinationField(), hiddenField],
  },
];

const utilityFooterBlocks: Template[] = [
  {
    name: 'copyright', label: 'Copyright',
    fields: [{
      ...footerText, description: 'Leave blank to use the current year and the site name.',
    }, hiddenField],
  },
  { name: 'policies', label: 'Policy links', fields: [footerLinks('Links'), hiddenField] },
  { name: 'social', label: 'Social links', fields: [linkList('links', 'Links', 'Use the full HTTPS address for each profile.', true), hiddenField] },
];

const footerAppearance = [
  { type: 'object', name: 'colors', label: 'Colors', fields: headerRowColors },
  { ...layoutField((name) => ['topSpacing', 'bottomSpacing', 'contentGap'].includes(name)), name: 'spacing', label: 'Spacing' },
  hiddenField,
] satisfies TinaField[];

function footerLayout(controls: TinaField[]): TinaField {
  const widthAndType = layoutField((name) => ['sectionWidth', 'textSize', 'topSpacing', 'bottomSpacing'].includes(name));
  return { ...widthAndType, label: 'Layout', fields: [
    ...widthAndType.fields.map((field) => ['topSpacing', 'bottomSpacing'].includes(field.name)
      ? { ...field, ui: { component: 'hidden' } }
      : field),
    ...controls,
  ] };
}

export const footerCollection = {
  name: 'footerGroup',
  label: 'Footer',
  path: 'src/content/footer',
  format: 'json',
  ui: { router: () => '/_cms/footer', allowedActions: groupActions },
  fields: [
    {
      type: 'object',
      name: 'sections',
      label: 'Sections',
      list: true,
      templates: [
        {
          name: 'footer',
          label: 'Main footer',
          ui: { defaultItem: { blocks: [{ _template: 'brand' }, { _template: 'menu', heading: 'Explore' }, { _template: 'contact' }] } },
          fields: [
            { type: 'object', name: 'blocks', label: 'Footer blocks', list: true, templates: mainFooterBlocks },
            footerLayout([headerChoice('columns', 'Desktop columns', { '1': 'One', '2': 'Two', '3': 'Three' }, '3')]),
            ...footerAppearance,
            { type: 'string', name: 'text', label: 'Footer text', ui: { component: 'textarea' } },
            footerLinks('Footer links'),
            linkList('socialLinks', 'Social links', 'Use the full https:// address for each profile.', true),
          ],
        },
        {
          name: 'utilities',
          label: 'Footer utilities',
          ui: { defaultItem: { blocks: [{ _template: 'copyright' }, { _template: 'policies' }, { _template: 'social' }] } },
          fields: [
            { type: 'object', name: 'blocks', label: 'Utility blocks', list: true, templates: utilityFooterBlocks },
            footerLayout([headerChoice('dividerStyle', 'Top divider', { line: 'Show', none: 'Hide' }, 'line')]),
            ...footerAppearance,
          ],
        },
        {
          name: 'text',
          label: 'Text',
          fields: [
            { type: 'string', name: 'heading', label: 'Heading' },
            { type: 'string', name: 'text', label: 'Text', ui: { component: 'textarea' } },
            layout(),
            hiddenField,
          ],
        },
      ],
    },
  ],
} satisfies Collection;

