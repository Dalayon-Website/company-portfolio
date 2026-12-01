import type { Collection, Template, TinaField } from 'tinacms';
import { copyText } from '../src/lib/rich-copy';
import { isExternalSiteLink, isInquiryEmail, isInternalSiteLink } from '../src/lib/site-links';
import { LinkDestination } from './link-destination';
import { hiddenField, layoutField } from './page-sections';
import { copyDefault, richCopyField } from './rich-copy';
import { colorField, paletteOptions } from './site-settings';

function destinationField(externalOnly = false): TinaField {
  return {
    type: 'string',
    name: 'href',
    label: 'Link',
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

function rowColors(row?: 'Top row' | 'Bottom row'): TinaField[] {
  return (['background', 'text'] as const).flatMap((role): TinaField[] => {
    const label = row ? row + ' ' + role : role === 'background' ? 'Background color' : 'Text color';
    return [
      { type: 'string', name: role, label,
        options: [{ value: 'default', label: 'Use global default' }, ...paletteOptions],
        ui: { format: (value) => value || 'default' } },
      colorField(role === 'background' ? 'customBackground' : 'customText', 'Custom ' + label.toLowerCase()),
    ];
  });
}

const announcements: TinaField = {
  type: 'object',
  name: 'messages',
  label: 'Announcements',
  list: true,
  ui: { itemProps: (item) => ({ label: copyText(item?.text) || 'New announcement' }) },
  fields: [
    richCopyField('text', 'Text', 'inline'),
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
              { ...headerChoice('position', 'Position', positions, 'left'),
                description: 'Manage the logo image and sizes in Global Settings → Brand.' },
            ] },
            { type: 'object', name: 'menu', label: 'Menu', fields: [
              headerChoice('position', 'Position', positions, 'right'),
              headerChoice('row', 'Row', { top: 'Top row', bottom: 'Bottom row' }, 'top'),
              headerChoice('mobile', 'Mobile menu', { inline: 'Show links', collapsible: 'Collapsible menu' }, 'inline'),
            ] },
            { ...headerLayout, label: 'Appearance', fields: [
              headerChoice('headerWidth', 'Width', { contained: 'Page', full: 'Full' }, 'contained'),
              headerChoice('height', 'Height', { standard: 'Standard', compact: 'Compact' }, 'standard'),
              { type: 'boolean', name: 'sticky', label: 'Sticky header' },
              { type: 'boolean', name: 'rowDivider', label: 'Divider between rows' },
              headerChoice('border', 'Bottom border', { line: 'Show', none: 'Hide' }, 'line'),
              ...headerLayout.fields,
            ] },
            { type: 'object', name: 'colors', label: 'Colors',
              description: 'Custom colors override palette choices. Clear a custom color to use the palette again.',
              fields: [
                ...rowColors('Top row'),
                { type: 'object', name: 'secondRow', label: 'Bottom row', fields: rowColors('Bottom row') },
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
              headerChoice('headerWidth', 'Section width', { contained: 'Page', full: 'Full' }, 'contained'),
              { type: 'boolean', name: 'divider', label: 'Bottom divider' },
              ...headerLayout.fields,
            ] },
            { type: 'object', name: 'colors', label: 'Colors', fields: rowColors() },
            { type: 'object', name: 'rotation', label: 'Navigation', fields: [
              headerChoice('display', 'Layout', { slider: 'Slider', grid: 'Grid' }, 'slider'),
              { ...headerChoice('columns', 'Columns', { '1': '1 column', '2': '2 columns', '3': '3 columns' }, '3'),
                description: 'The grid stacks in one column on small screens.' },
              { type: 'boolean', name: 'autoRotate', label: 'Auto-rotate announcements',
                description: 'Applies when there are two or more visible announcements.' },
              headerChoice('interval', 'Time to next announcement', announcementIntervals, '5'),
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

const footerHeading = richCopyField('heading', 'Heading', 'heading');
const footerText = richCopyField('text', 'Text');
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
  { name: 'menu', label: 'Menu', fields: [footerLinks('Menu'), footerHeading, hiddenField] },
  { name: 'text', label: 'Text', fields: [footerHeading, footerText, hiddenField] },
  {
    name: 'contact', label: 'Contact',
    fields: [footerHeading, { type: 'string', name: 'label', label: 'Label' }, destinationField(), footerEmail, hiddenField],
  },
];

const utilityFooterBlocks: Template[] = [
  {
    name: 'copyright', label: 'Copyright',
    fields: [{
      ...richCopyField('text', 'Text', 'inline'), description: 'Leave blank to use the current year and the site name.',
    }, hiddenField],
  },
  { name: 'policies', label: 'Policy links', fields: [footerLinks('Links'), hiddenField] },
  { name: 'social', label: 'Social media links', fields: [linkList('links', 'Links', 'Use the full HTTPS address for each profile.', true), hiddenField] },
];

const footerAppearance = [
  { type: 'object', name: 'colors', label: 'Appearance', fields: rowColors() },
  { ...layoutField((name) => ['topSpacing', 'bottomSpacing', 'contentGap'].includes(name)), name: 'spacing', label: 'Spacing' },
  hiddenField,
] satisfies TinaField[];

function footerLayout(controls: TinaField[], hasHeadings = false): TinaField {
  const widthAndType = layoutField((name) => name === 'sectionWidth' || name === 'textSize' || (hasHeadings && name === 'headingSize'));
  return { ...widthAndType, label: 'Layout', fields: [
    ...widthAndType.fields,
    { type: 'string', name: 'topSpacing', label: 'Top padding', ui: { component: 'hidden' } },
    { type: 'string', name: 'bottomSpacing', label: 'Bottom padding', ui: { component: 'hidden' } },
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
          ui: { defaultItem: { blocks: [{ _template: 'brand' }, { _template: 'menu', heading: copyDefault('Explore') }, { _template: 'contact' }] } },
          fields: [
            { type: 'object', name: 'blocks', label: 'Footer blocks', list: true, templates: mainFooterBlocks },
            footerLayout([headerChoice('columns', 'Desktop columns', { '1': 'One', '2': 'Two', '3': 'Three' }, '3')], true),
            ...footerAppearance,
            richCopyField('text', 'Footer text'),
            footerLinks('Footer links'),
            linkList('socialLinks', 'Social links', 'Use the full https:// address for each profile.', true),
          ],
        },
        {
          name: 'utilities',
          label: 'Policies and links',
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
            footerHeading,
            footerText,
            layoutField((name) => ['headingSize', 'textSize', 'topSpacing', 'bottomSpacing'].includes(name)),
            hiddenField,
          ],
        },
      ],
    },
  ],
} satisfies Collection;

