import type { TinaMarkdownProps, TinaRichTextNode, TinaRichTextRoot } from '@tinacms/astro/types';
import { parseMDX } from '@tinacms/mdx';
import { copyText, type RichCopy } from './rich-copy';

export function parseCopy(value: RichCopy): TinaMarkdownProps['content'] {
  if (typeof value !== 'string') return value;
  if (!value.trim()) return undefined;
  // The parser and the Astro renderer use the same Plate tree with separate type definitions.
  return parseMDX(value, { name: 'copy', type: 'rich-text', parser: { type: 'markdown' } }, (url) => url) as unknown as TinaRichTextRoot;
}

export function inlineCopy(value: ReturnType<typeof parseCopy>, links: boolean): TinaRichTextNode[] {
  function flatten(nodes: unknown[], separateBlocks: boolean): TinaRichTextNode[] {
    return nodes.flatMap((node, index) => {
      if (!node || typeof node !== 'object' || !('type' in node)) return [];
      const { type } = node;
      let children: TinaRichTextNode[] = [];
      if (type === 'text' || type === 'break' || (links && type === 'a')) children = [node as TinaRichTextNode];
      else if (type === 'invalid_markdown') children = [{ type: 'text', text: copyText(node) }];
      else if ('children' in node && Array.isArray(node.children)) children = flatten(node.children, type === 'ul' || type === 'ol' || type === 'blockquote');
      return separateBlocks && index > 0 && children.length ? [{ type: 'text', text: ' ' }, ...children] : children;
    });
  }
  return flatten(Array.isArray(value) ? value : value?.children ?? [], true);
}
