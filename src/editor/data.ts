import { requestWithMetadata } from '@tinacms/astro/data';
import client from '../../tina/__generated__/client';

export const getHomepage = () =>
  requestWithMetadata(client.queries.page({ relativePath: 'home.json' }), { priority: 'primary' });

export const getSiteSettings = () =>
  requestWithMetadata(client.queries.siteSettings({ relativePath: 'site.json' }), { priority: 'primary' });

export const getSitePage = (slug: string) =>
  requestWithMetadata(client.queries.sitePage({ relativePath: slug + '.json' }), { priority: 'primary' });

export const getProject = (slug: string) =>
  requestWithMetadata(client.queries.project({ relativePath: slug + '.md' }), { priority: 'primary' });

export type EditorProjectData = Awaited<ReturnType<typeof getProject>>['data']['project'];
