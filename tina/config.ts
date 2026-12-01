import { defineConfig, type Collection, type TinaField } from 'tinacms';
import type { LayoutSection } from '../src/lib/layout-groups';
import { copyText } from '../src/lib/rich-copy';
import { makeSitePageSlug } from '../src/lib/site-page-slug';
import { defaultStorySections, legacyMarqueeBlocks, legacyTextBlocks, type PageSection } from '../src/lib/page-sections';
import { settingsCollection } from './site-settings';
import { footerCollection, headerCollection } from './layout-groups';
import { keepGroupDraft, pageGroupLabel, withPageControls } from './page-groups';
import { sectionsField, sitePageSectionsField, storySectionsField } from './page-sections';
import { pageSeoField } from './seo';
import { organizeAdminMenu } from './admin-menu';
import { trackPreviewEdits } from './preview-history';
import { copyDefault, richCopyField } from './rich-copy';
import { installPreviewToolbar } from './preview-toolbar';

const hideTitleField: TinaField = {
  type: 'boolean', name: 'hideTitle', label: 'Hide page title',
  description: 'Hide the visible title while keeping the page name in the browser tab and navigation.',
};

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
    pageSeoField,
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
    hideTitleField,
    { type: 'boolean', name: 'draft', label: 'Draft', description: 'Keep this on until the page is ready to publish.' },
    { type: 'boolean', name: 'showInNavigation', label: 'Show in main navigation' },
    pageSeoField,
    sitePageSectionsField,
  ],
};

function articleFields(titleLabel: string): TinaField[] {
  return [
    { type: 'string', name: 'title', label: titleLabel, isTitle: true, required: true },
    hideTitleField,
    {
      ...richCopyField('summary', 'Summary', 'inline'), required: true,
      ui: { validate: (value: unknown) => copyText(value) ? undefined : 'Enter a summary.' },
    },
    { type: 'image', name: 'cover', label: 'Cover image' },
    { type: 'string', name: 'coverAlt', label: 'Cover image description' },
  ];
}

const articleDraftField: TinaField = {
  type: 'boolean', name: 'draft', label: 'Draft',
  description: 'Keep this on until the article is ready to publish.',
};

const projects: Collection = {
  name: 'project',
  label: 'Case studies',
  path: 'src/content/projects',
  format: 'md',
  ui: { router: ({ document }) => '/_cms/work/' + document._sys.relativePath.replace(/\.md$/, '') },
  defaultItem: () => ({ draft: true, sections: defaultStorySections }),
  fields: [
    ...articleFields('Project title'),
    { type: 'boolean', name: 'featured', label: 'Show under Featured work' },
    articleDraftField,
    pageSeoField,
    storySectionsField('Case study story'),
    { type: 'rich-text', name: 'body', label: 'Story content', isBody: true },
  ],
};

const blogs: Collection = {
  name: 'blog',
  label: 'Blogs',
  path: 'src/content/blogs',
  format: 'md',
  ui: {
    router: ({ document }) => '/_cms/blog/' + document._sys.relativePath.replace(/\.md$/, ''),
    allowedActions: { createFolder: false, createNestedFolder: false },
    filename: {
      description: 'The post URL. For example, studio-notes opens at /blog/studio-notes/.',
      slugify: ({ title }) => makeSitePageSlug(typeof title === 'string' ? title : ''),
      parse: makeSitePageSlug,
    },
  },
  defaultItem: () => ({ draft: true, date: new Date().toISOString(), sections: defaultStorySections }),
  fields: [
    ...articleFields('Post title'),
    { type: 'datetime', name: 'date', label: 'Post date' },
    articleDraftField,
    pageSeoField,
    storySectionsField('Blog post'),
    { type: 'rich-text', name: 'body', label: 'Post content', isBody: true },
  ],
};

export default defineConfig({
  branch: 'main',
  build: { publicFolder: '.tina-local', outputFolder: 'admin' },
  media: { tina: { publicFolder: 'public', mediaRoot: 'uploads' } },
  cmsCallback: (cms) => {
    organizeAdminMenu();
    installPreviewToolbar(cms);
    return cms;
  },
  formifyCallback: ({ formConfig, createForm }) => {
    const label = pageGroupLabel(formConfig.id);
    if (!label) return trackPreviewEdits(createForm(formConfig));

    const storyPath = typeof formConfig.id === 'string' && /src\/content\/(?:projects|blogs)\//.test(formConfig.id.replaceAll('\\', '/'));
    let initialValues = storyPath && formConfig.initialValues?.sections == null
      ? { ...formConfig.initialValues, sections: defaultStorySections }
      : formConfig.initialValues;
    if (label === 'Header' && Array.isArray(initialValues?.sections)) {
      const sections = initialValues.sections.map((section: LayoutSection | null) =>
        section?._template === 'announcement' && section.messages == null && typeof section.text === 'string' && section.text.trim()
          ? { ...section, messages: [{ text: copyDefault(section.text) }], text: null }
          : section);
      initialValues = { ...initialValues, sections };
    }
    if (label === 'Template' && Array.isArray(initialValues?.sections)) {
      const sections = initialValues.sections.map((section: PageSection | null) => {
        if (section?._template === 'text' && section.blocks == null) {
          return { ...section, blocks: legacyTextBlocks(section), body: null, eyebrow: null, supportingText: null };
        }
        if (section?._template === 'marquee' && section.marqueeBlocks == null && section.marqueeItems != null) {
          return { ...section, marqueeBlocks: legacyMarqueeBlocks(section), marqueeItems: null };
        }
        return section;
      });
      initialValues = { ...initialValues, sections };
    }
    return trackPreviewEdits(keepGroupDraft(withPageControls(createForm({ ...formConfig, label, initialValues }))));
  },
  schema: { collections: [homepage, pages, projects, blogs, headerCollection, footerCollection, settingsCollection] },
});
