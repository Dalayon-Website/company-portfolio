import type { QueryResult } from '@tinacms/astro/data';
import type { IslandRegistry } from '@tinacms/astro/experimental';
import type { FooterGroupQuery, HeaderGroupQuery, PageQuery, ProjectQuery, SitePageQuery, SiteSettingsQuery, WorkPageQuery } from '../../tina/__generated__/types';
import HomeSections from '../components/HomeSections.astro';
import SiteHeader from '../components/SiteHeader.astro';
import SiteFooter from '../components/SiteFooter.astro';
import { siteSettings } from '../lib/site-settings';
import EditorProject from './EditorProject.astro';
import SettingsBody from './SettingsBody.astro';
import { getFooterGroup, getHeaderGroup, getHomepage, getProject, getSitePage, getSiteSettings, getWorkIndex } from './data';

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
    propsFromData: (result) => ({ group: (result as QueryResult<FooterGroupQuery>).data.footerGroup }),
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
  'work-index': {
    fetch: () => getWorkIndex(),
    component: HomeSections,
    wrapper: { tag: 'main' },
    propsFromData: (result) => ({ data: (result as QueryResult<WorkPageQuery>).data.workPage, showTitle: true }),
  },
  project: {
    fetch: (_request, params) => getProject(params.get('slug') ?? ''),
    component: EditorProject,
    wrapper: { tag: 'main' },
    propsFromData: (result) => ({ project: (result as QueryResult<ProjectQuery>).data.project }),
  },
} satisfies IslandRegistry;
