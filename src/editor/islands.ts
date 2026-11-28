import type { QueryResult } from '@tinacms/astro/data';
import type { IslandRegistry } from '@tinacms/astro/experimental';
import type { SiteSettingsQuery } from '../../tina/__generated__/types';
import HomeSections from '../components/HomeSections.astro';
import SiteHeader from '../components/SiteHeader.astro';
import SiteFooter from '../components/SiteFooter.astro';
import { siteSettings } from '../lib/site-settings';
import EditorArticle from './EditorArticle.astro';
import SettingsBody from './SettingsBody.astro';
import { getPagePreview, getSiteSettings, type PagePreviewData } from './data';

function getScopedPage(_request: Request, params: URLSearchParams) {
  const document = params.get('document');
  const relativePath = params.get('relativePath');
  const group = params.get('group');
  if ((document !== 'page' && document !== 'sitePage' && document !== 'project' && document !== 'blog') ||
    !relativePath || (group !== 'template' && group !== 'header' && group !== 'footer')) {
    throw new Error('Invalid editor page scope');
  }
  return getPagePreview({ document, relativePath, group });
}

const pageData = (result: unknown) => (result as QueryResult<PagePreviewData>).data;

export const islands = {
  home: {
    fetch: getScopedPage,
    component: HomeSections,
    wrapper: { tag: 'main' },
    propsFromData: (result) => ({ data: pageData(result).page }),
  },
  'header-group': {
    fetch: getScopedPage,
    component: SiteHeader,
    wrapper: { tag: 'div' },
    propsFromData: (result) => ({
      group: pageData(result).headerGroup,
      settings: siteSettings,
      preview: true,
    }),
  },
  'footer-group': {
    fetch: getScopedPage,
    component: SiteFooter,
    wrapper: { tag: 'div' },
    propsFromData: (result) => ({
      group: pageData(result).footerGroup,
      settings: siteSettings,
      preview: true,
    }),
  },
  'site-settings': {
    fetch: () => getSiteSettings(),
    component: SettingsBody,
    wrapper: { tag: 'div' },
    propsFromData: (result) => ({ settings: (result as QueryResult<SiteSettingsQuery>).data.siteSettings }),
  },
  'site-page': {
    fetch: getScopedPage,
    component: HomeSections,
    wrapper: { tag: 'main' },
    propsFromData: (result) => ({ data: pageData(result).sitePage, showTitle: true }),
  },
  project: {
    fetch: getScopedPage,
    component: EditorArticle,
    wrapper: { tag: 'main' },
    propsFromData: (result) => ({
      entry: pageData(result).project,
      index: { href: '/work/', label: 'All work' },
    }),
  },
  blog: {
    fetch: getScopedPage,
    component: EditorArticle,
    wrapper: { tag: 'main' },
    propsFromData: (result) => ({
      entry: pageData(result).blog,
      index: { href: '/blog/', label: 'All posts' },
    }),
  },
} satisfies IslandRegistry;
