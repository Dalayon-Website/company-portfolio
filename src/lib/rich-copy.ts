import type { TinaMarkdownProps } from '@tinacms/astro/types';

export type RichCopy = string | TinaMarkdownProps['content'];

function getText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(getText).join(' ');
  if (!value || typeof value !== 'object') return '';
  if ('type' in value && value.type === 'break') return ' ';
  if ('text' in value && typeof value.text === 'string') return value.text;
  if ('value' in value && typeof value.value === 'string') return value.value;
  if (!('children' in value) || !Array.isArray(value.children)) return '';
  const separateBlocks = 'type' in value && ['root', 'ul', 'ol', 'li', 'blockquote'].includes(String(value.type));
  return value.children.map(getText).join(separateBlocks ? ' ' : '');
}

export function copyText(value: unknown) {
  return getText(value).trim();
}
