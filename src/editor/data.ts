import { requestWithMetadata } from '@tinacms/astro/data';
import client from '../../tina/__generated__/client';

const primaryForm = { priority: 'primary' } as const;

export const getHomepage = (primary = true) =>
  requestWithMetadata(client.queries.page({ relativePath: 'home.json' }), primary ? primaryForm : undefined);

export const getHeaderGroup = (primary = false) =>
  requestWithMetadata(client.queries.headerGroup({ relativePath: 'header.json' }), primary ? primaryForm : undefined);

export const getFooterGroup = (primary = false) =>
  requestWithMetadata(client.queries.footerGroup({ relativePath: 'footer.json' }), primary ? primaryForm : undefined);

export const getSiteSettings = () =>
  requestWithMetadata(client.queries.siteSettings({ relativePath: 'site.json' }), primaryForm);

export const getSitePage = (slug: string) =>
  requestWithMetadata(client.queries.sitePage({ relativePath: slug + '.json' }), primaryForm);

export const getProject = (slug: string) =>
  requestWithMetadata(client.queries.project({ relativePath: slug + '.md' }), primaryForm);

export const getBlogPost = (slug: string) =>
  requestWithMetadata(client.queries.blog({ relativePath: slug + '.md' }), primaryForm);

export type EditorProjectData = Awaited<ReturnType<typeof getProject>>['data']['project'];
export type EditorBlogData = Awaited<ReturnType<typeof getBlogPost>>['data']['blog'];
