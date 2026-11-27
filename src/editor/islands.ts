import type { QueryResult } from '@tinacms/astro/data';
import type { IslandRegistry } from '@tinacms/astro/experimental';
import type { BlogQuery, FooterGroupQuery, HeaderGroupQuery, PageQuery, ProjectQuery, SitePageQuery, SiteSettingsQuery } from '../../tina/__generated__/types';
import HomeSections from '../components/HomeSections.astro';
import SiteHeader from '../components/SiteHeader.astro';
import SiteFooter from '../components/SiteFooter.astro';
import { siteSettings } from '../lib/site-settings';
import EditorArticle from './EditorArticle.astro';
import SettingsBody from './SettingsBody.astro';
import { getBlogPost, getFooterGroup, getHeaderGroup, getHomepage, getProject, getSitePage, getSiteSettings } from './data';

export const islands = {
  home: {
    fetch: () => getHomepage(),
    component: HomeSections,
    wrapper: { tag: 'main' },
    propsFromData: (result) => ({ data: (result as QueryResult<PageQuery>).data.page }),
  },
  'header-group': {
    fetch: () => getHeaderGroup(),
    component: SiteHeader,
    wrapper: { tag: 'div' },
    propsFromData: (result) => ({
      group: (result as QueryResult<HeaderGroupQuery>).data.headerGroup,
      settings: siteSettings,
      preview: true,
    }),
  },
  'footer-group': {
    fetch: () => getFooterGroup(),
    component: SiteFooter,
    wrapper: { tag: 'div' },
    propsFromData: (result) => ({
      group: (result as QueryResult<FooterGroupQuery>).data.footerGroup,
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
    fetch: (_request, params) => getSitePage(params.get('slug') ?? ''),
    component: HomeSections,
    wrapper: { tag: 'main' },
    propsFromData: (result) => ({
      data: (result as QueryResult<SitePageQuery>).data.sitePage,
      showTitle: true,
    }),
  },
  project: {
    fetch: (_request, params) => getProject(params.get('slug') ?? ''),
    component: EditorArticle,
    wrapper: { tag: 'main' },
    propsFromData: (result) => ({
      entry: (result as QueryResult<ProjectQuery>).data.project,
      index: { href: '/work/', label: 'All work' },
    }),
  },
  blog: {
    fetch: (_request, params) => getBlogPost(params.get('slug') ?? ''),
    component: EditorArticle,
    wrapper: { tag: 'main' },
    propsFromData: (result) => ({
      entry: (result as QueryResult<BlogQuery>).data.blog,
      index: { href: '/blog/', label: 'All posts' },
    }),
  },
} satisfies IslandRegistry;
