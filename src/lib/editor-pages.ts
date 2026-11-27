export const headerDocument = 'src/content/header/header.json';
export const footerDocument = 'src/content/footer/footer.json';
export const homeDocument = 'src/content/pages/home.json';
export const workDocument = 'src/content/work-index/work.json';

export function contentPath(path: string) {
  return path.replaceAll('\\', '/').match(/(?:^|\/)(src\/content\/.*)$/)?.[1];
}

export function templatePreviewPath(document: string) {
  if (document === homeDocument) return '/_cms/home';
  if (document === workDocument) return '/_cms/work';
  const entry = document.match(/^src\/content\/(site-pages|projects)\/(.+)\.(?:json|md)$/);
  if (!entry) return undefined;
  const [, collection, slug] = entry;
  return '/_cms/' + (collection === 'site-pages' ? 'pages/' : 'work/') + slug.split('/').map(encodeURIComponent).join('/');
}

export type EditorPage = {
  name: string;
  path: string;
  url: string;
  publishedUrl?: string;
  showInNavigation?: boolean;
};
