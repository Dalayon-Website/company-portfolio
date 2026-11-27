import type { APIRoute } from 'astro';
import work from '../content/work-index/work.json';
import { contentPath, homeDocument, templatePreviewPath, workDocument, type EditorPage } from '../lib/editor-pages';
import { getProjects } from '../lib/projects';
import { getSitePages } from '../lib/site-pages';

export const prerender = false;

export const GET: APIRoute = async () => {
  const [pages, projects] = await Promise.all([getSitePages(), getProjects()]);
  const entries = [
    { name: 'Home', path: homeDocument },
    { name: work.title, path: workDocument },
    ...pages.map((page) => ({ name: page.data.title, path: 'src/content/site-pages/' + page.id + '.json' }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    ...projects.map((project) => ({
      name: project.data.title,
      path: project.filePath ? contentPath(project.filePath) : undefined,
    })),
  ];
  const options = entries.flatMap(({ name, path }): EditorPage[] => {
    const url = path && templatePreviewPath(path);
    return path && url ? [{ name, path, url }] : [];
  });
  return Response.json(options, { headers: { 'Cache-Control': 'no-store' } });
};
