import type { APIRoute } from 'astro';
import { blogPostPath, getBlogPosts } from '../lib/blogs';
import { contentPath, homeDocument, templatePreviewPath, type EditorPage } from '../lib/editor-pages';
import { getProjects, projectPath } from '../lib/projects';
import { getSitePages } from '../lib/site-pages';

export const prerender = false;

export const GET: APIRoute = async () => {
  const [pages, projects, posts] = await Promise.all([getSitePages(), getProjects(), getBlogPosts(true)]);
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
    })),
    ...posts.map((post) => ({
      name: post.data.title,
      path: post.filePath ? contentPath(post.filePath) : undefined,
      publishedUrl: post.data.draft ? undefined : blogPostPath(post),
    })),
  ];
  const options = entries.flatMap(({ name, path, publishedUrl, showInNavigation }): EditorPage[] => {
    const url = path && templatePreviewPath(path);
    return path && url ? [{ name, path, url, publishedUrl, showInNavigation }] : [];
  });
  return Response.json(options, { headers: { 'Cache-Control': 'no-store' } });
};
