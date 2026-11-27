import { createElement, useEffect, useState, type ChangeEvent } from 'react';
import { useCMS, type AnyField, type Form } from 'tinacms';
import { contentPath, footerDocument, headerDocument, templatePreviewPath, type EditorPage } from '../src/lib/editor-pages';

export function pageGroupLabel(formId: unknown) {
  const path = typeof formId === 'string' ? contentPath(formId) : undefined;
  if (!path) return undefined;
  if (path === headerDocument) return 'Header';
  if (path === footerDocument) return 'Footer';
  return templatePreviewPath(path) ? 'Template' : undefined;
}

type GroupDraft = { values?: Record<string, unknown> };
let draftScope: { route: string; groups: Map<string, GroupDraft> } | undefined;

export function keepGroupDraft(form: Form) {
  if (typeof window === 'undefined' || !window.location.hash.startsWith('#/~/')) return form;
  const route = window.location.hash;
  if (draftScope?.route !== route) draftScope = { route, groups: new Map() };

  const { groups } = draftScope;
  const path = String(form.id);
  const previous = groups.get(path)?.values;
  const draft: GroupDraft = {};
  groups.set(path, draft);

  // Saving can reload the preview and recreate Tina's forms for the same page.
  if (previous) {
    const current = form.values ?? {};
    const fields = new Set([...Object.keys(current), ...Object.keys(previous)]);
    form.finalForm.batch(() => {
      for (const field of fields) {
        if (JSON.stringify(current[field]) !== JSON.stringify(previous[field])) form.change(field, previous[field]);
      }
    });
  }

  form.subscribe(({ dirty, values }) => {
    if (groups.get(path) === draft) draft.values = dirty ? values : undefined;
  }, { values: true, dirty: true });
  return form;
}

function PageGroups() {
  const cms = useCMS();
  const { forms, activeFormId } = cms.state;
  const [pages, setPages] = useState<EditorPage[]>([]);

  useEffect(() => {
    const abort = new AbortController();
    fetch('/_cms/page-options', { signal: abort.signal }).then(async (response) => {
      if (response.ok) setPages(await response.json());
    }).catch(() => {
      // Tina's collection menu remains available during an editor restart.
    });
    return () => abort.abort();
  }, []);

  const groups = ['Header', 'Template', 'Footer'].map((label) => ({
    label,
    form: forms.find(({ tinaForm }) => pageGroupLabel(tinaForm.id) === label)?.tinaForm,
  }));
  const templateId = groups[1].form?.id;
  const activePage = typeof templateId === 'string' ? contentPath(templateId) : undefined;
  const onPageChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const page = pages.find(({ path }) => event.target.value === path);
    if (!page || page.path === activePage) return;
    if (forms.some(({ tinaForm }) => tinaForm.dirty) &&
      !window.confirm('Switch pages and discard unsaved changes?')) return;
    draftScope = undefined;
    window.location.hash = '/~' + page.url;
  };

  return createElement('nav', { 'aria-label': 'Page groups', className: 'mb-4 grid gap-2' },
    pages.length > 0 && createElement('label', { className: 'grid gap-1 text-sm font-medium' },
      'Page',
      createElement('select', {
        value: activePage ?? '',
        onChange: onPageChange,
        className: 'w-full rounded border border-gray-200 bg-white px-3 py-2',
      },
      !pages.some(({ path }) => path === activePage) && createElement('option', { value: '', disabled: true }, 'Choose a page'),
      ...pages.map(({ name, path }) => createElement('option', { key: path, value: path }, name)))),
    ...groups.map(({ label, form }) => {
      const active = form && form.id === activeFormId;
      return createElement('button', {
        key: label,
        type: 'button',
        disabled: !form,
        'aria-current': active ? 'true' : undefined,
        className: 'flex items-center justify-between rounded border bg-white px-3 py-2 text-left text-sm focus-visible:ring-2 ' +
          (active ? 'border-blue-500 font-semibold' : 'border-gray-200'),
        onClick: () => form && cms.dispatch({ type: 'forms:set-active-form-id', value: form.id }),
      }, label, createElement('span', { className: 'text-xs text-gray-500' }, label === 'Template' ? 'Current page' : 'Global'));
    }),
  );
}

export const pageGroupsField: AnyField = { name: '_pageGroups', component: PageGroups };
