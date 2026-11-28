import type { TinaField } from 'tinacms';
import type { TinaRichTextRoot } from '@tinacms/astro/types';

export function copyDefault(text: string): TinaRichTextRoot {
  return { type: 'root', children: [{ type: 'p', children: [{ type: 'text', text }] }] };
}

export function richCopyField(name: string, label: string, style: 'block' | 'inline' | 'heading' = 'block'): Extract<TinaField, { type: 'rich-text' }> {
  return {
    type: 'rich-text', name, label,
    overrides: {
      toolbar: style === 'block' ? ['heading', 'bold', 'italic', 'link', 'ul', 'ol']
        : style === 'inline' ? ['bold', 'italic', 'link'] : ['bold', 'italic'],
      headingLevels: style === 'block' ? ['h3', 'h4'] : [],
      showFloatingToolbar: false,
    },
  };
}
