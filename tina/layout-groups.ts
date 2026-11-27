import type { Collection, TinaField } from 'tinacms';
import { isExternalSiteLink, isInternalSiteLink } from '../src/lib/site-links';
import { layoutField } from './page-sections';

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
      { type: 'string', name: 'label', label: 'Label', required: true },
      {
        type: 'string',
        name: 'href',
        label: 'Destination',
        required: true,
        ui: {
          validate: (value: unknown) => {
            if (typeof value !== 'string' || !value.trim()) return 'Enter a destination.';
            const href = value.trim();
            if (isExternalSiteLink(href) || (!externalOnly && isInternalSiteLink(href))) return undefined;
            return externalOnly ? 'Use an https:// address.' : 'Use a site path such as /work/ or an https:// address.';
          },
        },
      },
    ],
  };
}

const groupActions = { create: false, delete: false, createFolder: false, createNestedFolder: false };
const layout = () => layoutField((name) => ['textSize', 'topSpacing', 'bottomSpacing'].includes(name));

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
            linkList('links', 'Header links', 'Drag to reorder. Published pages opted into navigation are added after these links.'),
            layout(),
          ],
        },
        {
          name: 'announcement',
          label: 'Announcement bar',
          fields: [
            { type: 'string', name: 'text', label: 'Announcement', required: true },
            layout(),
          ],
        },
      ],
    },
  ],
} satisfies Collection;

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
          fields: [
            { type: 'string', name: 'text', label: 'Footer text', ui: { component: 'textarea' } },
            linkList('links', 'Footer links', 'Drag to reorder. Links to draft or missing pages are hidden.'),
            linkList('socialLinks', 'Social links', 'Use the full https:// address for each profile.', true),
            layout(),
          ],
        },
        {
          name: 'text',
          label: 'Text',
          fields: [
            { type: 'string', name: 'heading', label: 'Heading' },
            { type: 'string', name: 'text', label: 'Text', ui: { component: 'textarea' } },
            layout(),
          ],
        },
      ],
    },
  ],
} satisfies Collection;

