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

export function labelRichTextFields(root: HTMLElement) {
  const selector = '.tina-prose [data-slate-editor="true"]';
  let nextId = 0;

  function labelEditor(editor: HTMLElement) {
    const box = editor.closest<HTMLElement>('.tina-prose');
    const label = box?.parentElement?.querySelector<HTMLLabelElement>(':scope > label[for]');
    if (!box || !label) return;
    box.dataset.dalayonRichText = '';
    label.dataset.dalayonRichTextLabel = '';
    if (editor.hasAttribute('aria-label') || editor.hasAttribute('aria-labelledby')) return;

    // Tina's visual label points to a field name, but Slate's editable has no matching id.
    const description = label.querySelector<HTMLElement>(':scope > span.italic');
    const name = Array.from(label.childNodes).filter((part) => part !== description)
      .map((part) => part.textContent).join('').trim();
    if (!name) return;
    if (description) {
      description.id ||= `dalayon-rich-text-help-${++nextId}`;
      editor.setAttribute('aria-label', name);
      editor.setAttribute('aria-describedby', description.id);
    } else {
      label.id ||= `dalayon-rich-text-label-${++nextId}`;
      editor.setAttribute('aria-labelledby', label.id);
    }
  }

  const scan = (element: Element) => {
    if (element instanceof HTMLElement && element.matches(selector)) labelEditor(element);
    element.querySelectorAll<HTMLElement>(selector).forEach(labelEditor);
  };

  const observer = new MutationObserver((changes) => {
    for (const { addedNodes } of changes) {
      for (const node of addedNodes) if (node instanceof Element) scan(node);
    }
  });
  observer.observe(root, { childList: true, subtree: true });
  scan(root);

  root.addEventListener('click', (event) => {
    if (event.defaultPrevented || !(event.target instanceof Element) || event.target.closest('a, button')) return;
    const label = event.target.closest('label[data-dalayon-rich-text-label]');
    label?.parentElement?.querySelector<HTMLElement>(selector)?.focus();
  });
}
