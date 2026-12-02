import { articleCategoryKey, filterArticleCategories } from './article-categories';
import type { EditorPage } from './editor-pages';
import { copyText } from './rich-copy';
import { sectionImagePath } from './section-media';
import { internalLinkPath, isExternalSiteLink } from './site-links';
import { getSectionVideo, type SectionVideo } from './video-media';

type Content = Record<string, unknown>;
export type PublishIssue = {
  priority: 'fix' | 'review';
  path: string;
  message: string;
  asset?: string;
  url?: string;
};

function record(value: unknown): Content {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Content : {};
}

function visibleItems(value: unknown): Content[] {
  if (!Array.isArray(value)) return [];
  return value.filter((entry): entry is Content => Boolean(entry && typeof entry === 'object' && !entry.hidden));
}

function image(value: unknown): value is string {
  return typeof value === 'string' && Boolean(sectionImagePath(value));
}

function hasCopy(node: Content, fields: string[]) {
  return fields.some((field) => Boolean(copyText(node[field])));
}

function hasCardContent(node: Content) {
  return hasCopy(node, ['heading', 'body', 'eyebrow', 'supportingText']) ||
    image(node.image) || image(node.mobileImage) ||
    Boolean(copyText(node.buttonLabel) && copyText(node.primaryHref));
}

function emptySection(section: Content, document: Content): string | undefined {
  switch (section._template) {
    case 'hero': {
      const media = record(section.media);
      return hasCardContent(section) || image(media.image) || image(media.mobileImage) ? undefined : 'Add a hero image or text.';
    }
    case 'story': return hasCopy(document, ['body', 'summary']) ? undefined : 'Add the story or summary.';
    case 'faq': return visibleItems(section.questions).some((item) => copyText(item.question) && copyText(item.answer))
      ? undefined : 'Add a complete question and answer.';
    case 'video': return getSectionVideo(record(section.video) as SectionVideo) ? undefined : 'Add a playable video file or URL.';
    case 'gallery': return visibleItems(section.photos).some((item) => image(item.image)) ? undefined : 'Add an image to the gallery.';
    case 'multicolumn': return visibleItems(section.columns).some(hasCardContent) ? undefined : 'Add content to a visible column.';
    case 'multirow': return visibleItems(section.rows).some(hasCardContent) ? undefined : 'Add content to a visible row.';
    case 'slideshow': return visibleItems(section.slides).some((item) =>
      hasCardContent(item) || hasCopy(item, ['text'])) ? undefined : 'Add content or an image to a visible slide.';
    case 'text': return visibleItems(section.blocks).some((item) =>
      hasCopy(item, ['heading', 'text']) || Boolean(copyText(item.buttonLabel) && copyText(item.primaryHref))) ||
      hasCopy(section, ['heading', 'body', 'eyebrow', 'supportingText']) ? undefined : 'Add text or a linked button.';
    case 'image': return hasCardContent(section) ? undefined : 'Add an image or text.';
    case 'marquee': return visibleItems(section.marqueeBlocks).some((item) =>
      item._template === 'logo' || (item._template === 'icon' && (copyText(item.icon) || image(item.image))) ||
      Boolean(copyText(item.text) || image(item.image))) ||
      visibleItems(section.marqueeItems).some((item) => image(item.image) || copyText(item.text))
      ? undefined : 'Add marquee text, a logo, or an icon.';
    case 'announcement': return visibleItems(section.messages).some((item) => Boolean(copyText(item.text))) || copyText(section.text)
      ? undefined : 'Add a visible announcement.';
    default: return undefined;
  }
}

export function hasTemplateContent(value: unknown) {
  const document = record(value);
  return visibleItems(document.sections).some((section) => !emptySection(section, document));
}

const copyFields = ['title', 'heading', 'eyebrow', 'supportingText', 'text', 'caption', 'body', 'summary', 'label', 'buttonLabel', 'secondaryLabel', 'question', 'answer'];
const sectionLists = ['sections', 'slides', 'blocks', 'rows', 'columns', 'photos', 'questions', 'messages', 'links', 'socialLinks', 'marqueeBlocks', 'marqueeItems'];
const sampleCopy = /^(?:asdas(?:da)?|dsadsa|asdf+|lorem ipsum\b.*|announcement text \d+|example (?:blog post|case study)|add (?:your text|the approved company introduction) here\.?)$|\ba draft (?:for trying|you can use to try)\b|\breplace this draft with your post\b/i;

export function getPublishIssues(value: unknown, pages?: readonly EditorPage[], activePath?: string, validateNavigation = false) {
  const document = record(value);
  const issues: PublishIssue[] = [];
  const published = pages && new Set(pages.flatMap((page) => page.publishedUrl && page.path !== activePath ? [page.publishedUrl] : []));
  const activePage = pages?.find((page) => page.path === activePath);
  if (activePage && (activePage.url === '/_cms/home' || document.draft === false)) {
    const publicPath = activePage.url === '/_cms/home' ? '/' : activePage.url.replace(/^\/_cms(?:\/pages(?=\/))?/, '') + '/';
    published?.add(activePage.publishedUrl ?? publicPath);
  }

  function checkLink(node: Content, path: string, labelField: string, hrefField: string) {
    const href = copyText(node[hrefField]);
    const label = copyText(node[labelField]);
    const destination = internalLinkPath(href);
    if (!href && (hrefField !== 'href' || path.includes('.links.') || node._template === 'button') && label) {
      issues.push({ priority: 'fix', path: path + '.' + hrefField, message: 'Choose a destination for “' + label + '”.' });
    } else if (href && ((destination && published && !published.has(destination)) || (!destination && !isExternalSiteLink(href)))) {
      issues.push({ priority: 'fix', path: path + '.' + hrefField, message: 'Check unavailable link ' + href + '.' });
    } else if (destination && pages?.some((page) => page.publishedUrl === destination && page.path !== activePath && page.hasContent === false)) {
      issues.push({ priority: 'fix', path: path + '.' + hrefField, message: 'This link leads to a page with no ready content.' });
    }
  }

  function inspect(node: Content, path: string) {
    for (const field of copyFields) {
      if (sampleCopy.test(copyText(node[field]))) issues.push({ priority: 'fix', path: path ? path + '.' + field : field, message: 'Replace sample copy in ' + field.replace(/([A-Z])/g, ' $1').toLowerCase() + '.' });
    }
    const asset = [node.image, node.mobileImage].find(image);
    if (asset && !copyText(node.alt)) {
      issues.push({ priority: 'review', path: path + '.alt', asset, message: 'Check image alt text. Describe any information the image conveys.' });
    }
    if (copyText(node.cover) && !copyText(node.coverAlt)) {
      issues.push({ priority: 'review', path: 'coverAlt', asset: copyText(node.cover), message: 'Check cover image alt text. Describe any information the image conveys.' });
    }
    if (node._template !== 'newsletter') checkLink(node, path, 'buttonLabel', 'primaryHref');
    checkLink(node, path, 'label', 'href');
    if (node.buttons) checkLink(record(node.buttons), path + '.buttons', 'secondaryLabel', 'secondaryHref');
    if (node.media) inspect(record(node.media), path + '.media');
    if (node.videoCaption) inspect(record(node.videoCaption), path + '.videoCaption');
    for (const field of sectionLists) {
      const list = node[field];
      if (!Array.isArray(list)) continue;
      list.forEach((value, index) => {
        if (!value || typeof value !== 'object' || value.hidden) return;
        const itemPath = [path, field, index].filter((part) => part !== '').join('.');
        if (field === 'sections') {
          const empty = emptySection(value, document);
          if (empty) issues.push({ priority: 'review', path: itemPath, message: empty });
          if (pages && ['work', 'listing', 'posts'].includes(value._template)) {
            const blog = value._template === 'posts';
            const entries = pages.filter((page) => page.publishedUrl && page.url.startsWith(blog ? '/_cms/blog/' : '/_cms/work/') &&
              (value._template !== 'work' || page.featured));
            const filter = blog ? value.blogCategoryFilter : value.projectCategoryFilter;
            if (!filterArticleCategories(entries, typeof filter === 'string' ? articleCategoryKey(filter) : undefined).length) {
              issues.push({ priority: 'review', path: itemPath, message: 'No published ' + (blog ? 'posts' : 'case studies') + ' match this section.' });
            }
          }
        }
        inspect(value, itemPath);
      });
    }
  }

  inspect(document, '');
  if (validateNavigation && document.showInNavigation === true && document.draft === false && !hasTemplateContent(document)) {
    issues.push({ priority: 'fix', path: 'showInNavigation', message: 'This page is in navigation and needs visible content.' });
  }
  if (validateNavigation && activePath) {
    for (const page of pages ?? []) {
      if (page.path === activePath || !page.publishedUrl || !page.showInNavigation || page.hasContent !== false) continue;
      issues.push({ priority: 'fix', path: 'showInNavigation', url: page.url, message: '“' + page.name + '” is in navigation and needs visible content.' });
    }
  }
  return issues;
}
