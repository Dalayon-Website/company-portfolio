import { defineConfig, type Collection, type TinaField } from 'tinacms';
import { makeSitePageSlug } from '../src/lib/site-page-slug';
import { defaultStorySections } from '../src/lib/page-sections';
import { settingsCollection } from './site-settings';
import { footerCollection, headerCollection } from './layout-groups';
import { keepGroupDraft, pageGroupLabel, withPageControls } from './page-groups';
import { projectSectionsField, sectionsField, workSectionsField } from './page-sections';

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
    sectionsField,
  ],
};

const work: Collection = {
  name: 'workPage',
  label: 'Work index',
  path: 'src/content/work-index',
  format: 'json',
  ui: {
    router: () => '/_cms/work',
    allowedActions: { create: false, delete: false, createFolder: false, createNestedFolder: false },
  },
  fields: [
    { type: 'string', name: 'title', label: 'Browser tab title', isTitle: true, required: true },
    hideTitleField,
    workSectionsField,
  ],
};

const projects: Collection = {
  name: 'project',
  label: 'Case studies',
  path: 'src/content/projects',
  format: 'md',
  ui: { router: ({ document }) => '/_cms/work/' + document._sys.relativePath.replace(/\.md$/, '') },
  defaultItem: () => ({ draft: true, sections: defaultStorySections }),
  fields: [
    { type: 'string', name: 'title', label: 'Project title', isTitle: true, required: true },
    hideTitleField,
    { type: 'string', name: 'summary', label: 'Summary', required: true, ui: { component: 'textarea' } },
    { type: 'image', name: 'cover', label: 'Cover image' },
    { type: 'string', name: 'coverAlt', label: 'Cover image description' },
    { type: 'boolean', name: 'featured', label: 'Show under Featured work' },
    { type: 'boolean', name: 'draft', label: 'Draft' },
    projectSectionsField,
    { type: 'rich-text', name: 'body', label: 'Story content', isBody: true },
  ],
};

export default defineConfig({
  branch: 'main',
  build: { publicFolder: '.tina-local', outputFolder: 'admin' },
  media: { tina: { publicFolder: 'public', mediaRoot: 'uploads' } },
  formifyCallback: ({ formConfig, createForm }) => {
    const label = pageGroupLabel(formConfig.id);
    if (!label) return createForm(formConfig);

    const projectPath = typeof formConfig.id === 'string' && formConfig.id.replaceAll('\\', '/').includes('src/content/projects/');
    const initialValues = projectPath && formConfig.initialValues?.sections == null
      ? { ...formConfig.initialValues, sections: defaultStorySections }
      : formConfig.initialValues;
    return keepGroupDraft(withPageControls(createForm({ ...formConfig, label, initialValues })));
  },
  schema: { collections: [pages, projects, homepage, work, headerCollection, footerCollection, settingsCollection] },
});
