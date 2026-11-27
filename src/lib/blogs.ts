import { getCollection, type CollectionEntry } from 'astro:content';

type BlogPost = CollectionEntry<'blogs'>;

export async function getBlogPosts(includeDrafts = false) {
  const posts = await getCollection('blogs', ({ data }) => includeDrafts || !data.draft);
  return posts.sort((a, b) => (b.data.date?.getTime() ?? 0) - (a.data.date?.getTime() ?? 0) || a.data.title.localeCompare(b.data.title));
}

export function blogPostPath(post: BlogPost) {
  return '/blog/' + post.id.split('/').map(encodeURIComponent).join('/') + '/';
}
