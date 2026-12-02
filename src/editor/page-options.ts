import type { APIRoute } from 'astro';
import { visibleArticleCategory, type EditorArticleCategories } from '../lib/article-categories';
import { blogPostPath, getBlogPosts } from '../lib/blogs';
import { contentPath, homeDocument, templatePreviewPath, type EditorPage } from '../lib/editor-pages';
import { getProjects, projectPath } from '../lib/projects';
import { getSitePages } from '../lib/site-pages';
import { siteSettings } from '../lib/site-settings';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const categoryOptions = url.searchParams.get('view') === 'article-categories';
  const headers = { 'Cache-Control': 'no-store' };
  const [pages, projects, posts] = await Promise.all([categoryOptions ? [] : getSitePages(), getProjects(true), getBlogPosts(true)]);
  if (categoryOptions) {
    return Response.json({
      categories: { blog: posts.map(({ data }) => data.category), project: projects.map(({ data }) => data.category) },
      removed: siteSettings.removedArticleCategories,
    } satisfies EditorArticleCategories, { headers });
  }
  const entries: (Omit<EditorPage, 'path' | 'url'> & { path?: string })[] = [
    { name: 'Home', path: homeDocument, publishedUrl: '/' },
    ...pages.map((page) => ({
      name: page.data.title,
      path: 'src/content/site-pages/' + page.id + '.json',
      publishedUrl: page.data.draft ? undefined : '/' + page.id + '/',
      showInNavigation: page.data.showInNavigation,
    }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    ...projects.map((project) => ({
      name: project.data.title,
      path: project.filePath ? contentPath(project.filePath) : undefined,
      publishedUrl: project.data.draft ? undefined : projectPath(project),
      category: visibleArticleCategory(project.data.category, siteSettings.removedArticleCategories?.project),
    })),
    ...posts.map((post) => ({
      name: post.data.title,
      path: post.filePath ? contentPath(post.filePath) : undefined,
      publishedUrl: post.data.draft ? undefined : blogPostPath(post),
      category: visibleArticleCategory(post.data.category, siteSettings.removedArticleCategories?.blog),
    })),
  ];
  const options = entries.flatMap(({ path, ...entry }): EditorPage[] => {
    const url = path && templatePreviewPath(path);
    return path && url ? [{ ...entry, path, url }] : [];
  });
  return Response.json(options, { headers });
};
