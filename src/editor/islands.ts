import type { QueryResult } from '@tinacms/astro/data';
import type { IslandRegistry } from '@tinacms/astro/experimental';
import type { PageQuery, ProjectQuery, SitePageQuery, SiteSettingsQuery } from '../../tina/__generated__/types';
import HomeSections from '../components/HomeSections.astro';
import EditorProject from './EditorProject.astro';
import SettingsBody from './SettingsBody.astro';
import { getHomepage, getProject, getSitePage, getSiteSettings } from './data';

export const islands = {
  home: {
    fetch: () => getHomepage(),
    component: HomeSections,
    wrapper: { tag: 'main' },
    propsFromData: (result) => ({ data: (result as QueryResult<PageQuery>).data.page }),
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
    component: EditorProject,
    wrapper: { tag: 'main', className: 'section' },
    propsFromData: (result) => ({ project: (result as QueryResult<ProjectQuery>).data.project }),
  },
} satisfies IslandRegistry;
