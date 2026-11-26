import { getCollection, type CollectionEntry } from 'astro:content';

export type Project = CollectionEntry<'projects'>;

export async function getProjects() {
  const projects = await getCollection('projects', ({ data }) => import.meta.env.DEV || !data.draft);
  return projects.sort((a, b) => a.data.title.localeCompare(b.data.title));
}

export function projectPath(project: Project) {
  return '/work/' + project.id.split('/').map(encodeURIComponent).join('/') + '/';
}
