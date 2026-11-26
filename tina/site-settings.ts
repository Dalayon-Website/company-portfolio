import type { Collection, TinaField } from 'tinacms';
import { isExternalSiteLink, isInternalSiteLink, isInquiryEmail } from '../src/lib/site-links';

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

export const settingsCollection: Collection = {
  name: 'siteSettings',
  label: 'Site Settings',
  path: 'src/content/settings',
  format: 'json',
  ui: {
    router: () => '/_cms/settings',
    allowedActions: { create: false, delete: false, createFolder: false, createNestedFolder: false },
  },
  fields: [
    { type: 'string', name: 'siteName', label: 'Site name', isTitle: true, required: true },
    { type: 'image', name: 'logo', label: 'Header logo' },
    {
      type: 'string',
      name: 'inquiryEmail',
      label: 'Inquiry email',
      description: 'Used by Contact sections when their own email field is empty.',
      ui: {
        validate: (value: unknown) => typeof value !== 'string' || !value.trim() || isInquiryEmail(value.trim())
          ? undefined
          : 'Enter an email address such as hello@example.com.',
      },
    },
    linkList('headerLinks', 'Header links', 'Drag to reorder. Links to draft or missing site pages are hidden. Pages opted into navigation are added after these links.'),
    { type: 'string', name: 'footerText', label: 'Footer text', ui: { component: 'textarea' } },
    linkList('footerLinks', 'Footer links', 'Drag to reorder. Links to draft or missing site pages are hidden.'),
    linkList('socialLinks', 'Social links', 'Use the full https:// address for each profile.', true),
  ],
};
