import type { APIRoute } from 'astro';
import { visibleArticleCategory, type EditorArticleCategories } from '../lib/article-categories';
import { blogPostPath, getBlogPosts } from '../lib/blogs';
import { contentPath, homeDocument, templatePreviewPath, type EditorPage } from '../lib/editor-pages';
import { getProjects, projectPath } from '../lib/projects';
import { hasTemplateContent } from '../lib/publish-readiness';
import { getSitePages } from '../lib/site-pages';
import { siteSettings } from '../lib/site-settings';
import { getCloudPageOptions } from './cloud-page-options';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const categoryOptions = url.searchParams.get('view') === 'article-categories';
  const collection = url.searchParams.get('collection');
  const headers = { 'Cache-Control': 'no-store' };
  if (collection !== null && collection !== 'sitePage' && collection !== 'project' && collection !== 'blog') {
    return new Response(null, { status: 400, headers });
  }
  if (import.meta.env.PROD) return Response.json(await getCloudPageOptions(collection, categoryOptions), { headers });
  const [pages, projects, posts] = await Promise.all([
    !categoryOptions && (!collection || collection === 'sitePage') ? getSitePages() : [],
    categoryOptions || !collection || collection === 'project' ? getProjects(true) : [],
    categoryOptions || !collection || collection === 'blog' ? getBlogPosts(true) : [],
  ]);
  if (categoryOptions) {
    return Response.json({
      categories: { blog: posts.map(({ data }) => data.category), project: projects.map(({ data }) => data.category) },
      removed: siteSettings.removedArticleCategories,
    } satisfies EditorArticleCategories, { headers });
  }
  const entries: (Omit<EditorPage, 'path' | 'url'> & { path?: string })[] = [
    ...(!collection ? [{ name: 'Home', path: homeDocument, publishedUrl: '/' }] : []),
    ...pages.map((page) => ({
      name: page.data.title,
      path: 'src/content/site-pages/' + page.id + '.json',
      publishedUrl: page.data.draft ? undefined : '/' + page.id + '/',
      showInNavigation: page.data.showInNavigation,
      hideTitle: page.data.hideTitle,
      hasContent: hasTemplateContent(page.data),
    }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    ...projects.map((project) => ({
      name: project.data.title,
      path: project.filePath ? contentPath(project.filePath) : undefined,
      publishedUrl: project.data.draft ? undefined : projectPath(project),
      featured: project.data.featured === true,
      author: project.data.author,
      date: project.data.date?.toISOString(),
      hideTitle: project.data.hideTitle,
      category: visibleArticleCategory(project.data.category, siteSettings.removedArticleCategories?.project),
    })),
    ...posts.map((post) => ({
      name: post.data.title,
      path: post.filePath ? contentPath(post.filePath) : undefined,
      publishedUrl: post.data.draft ? undefined : blogPostPath(post),
      author: post.data.author,
      date: post.data.date?.toISOString(),
      hideTitle: post.data.hideTitle,
      category: visibleArticleCategory(post.data.category, siteSettings.removedArticleCategories?.blog),
    })),
  ];
  const options = entries.flatMap(({ path, ...entry }): EditorPage[] => {
    const url = path && templatePreviewPath(path);
    return path && url ? [{ ...entry, path, url }] : [];
  });
  return Response.json(options, { headers });
};
