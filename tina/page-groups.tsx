import React, { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { FieldsBuilder, useCMS, type AnyField, type Form } from 'tinacms';
import { contentPath, footerDocument, headerDocument, templatePreviewPath } from '../src/lib/editor-pages';
import { useEditorPages } from './editor-pages';
import { Chevron, Disclosure, SectionOutline, useDisclosureState } from './section-outline';

const pageGroupLabels = ['Header', 'Template', 'Footer'] as const;

export function pageGroupLabel(formId: unknown) {
  const path = typeof formId === 'string' ? contentPath(formId) : undefined;
  if (!path) return undefined;
  if (path === headerDocument) return 'Header';
  if (path === footerDocument) return 'Footer';
  return templatePreviewPath(path) ? 'Template' : undefined;
}

type GroupDraft = { values?: Record<string, unknown> };
let previewState: { route: string; drafts: Map<string, GroupDraft>; disclosures: Map<string, boolean> } | undefined;

function getPreviewState(route: string) {
  if (previewState?.route !== route) previewState = { route, drafts: new Map(), disclosures: new Map() };
  return previewState;
}

export function keepGroupDraft(form: Form) {
  if (typeof window === 'undefined' || !window.location.hash.startsWith('#/~/')) return form;
  const { drafts } = getPreviewState(window.location.hash);
  const path = String(form.id);
  const previous = drafts.get(path)?.values;
  const draft: GroupDraft = {};
  drafts.set(path, draft);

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
    if (drafts.get(path) === draft) draft.values = dirty ? values : undefined;
  }, { values: true, dirty: true });
  return form;
}

function PageControls() {
  const cms = useCMS();
  const { forms, activeFormId } = cms.state;
  const pages = useEditorPages();
  const { disclosures } = getPreviewState(window.location.hash);
  const template = findTemplateForm(forms);
  const templateId = template?.tinaForm.id;
  const activePage = typeof templateId === 'string' ? contentPath(templateId) : undefined;
  const caseStudies = pages?.filter(({ url }) => url.startsWith('/_cms/work/')) ?? [];
  const sitePages = pages?.filter(({ url }) => !url.startsWith('/_cms/work/')) ?? [];
  const groups = pageGroupLabels.map((label) => ({
    label,
    form: forms.find(({ tinaForm }) => pageGroupLabel(tinaForm.id) === label)?.tinaForm,
  }));
  const publishedPaths = pages && new Set(pages.flatMap(({ publishedUrl }) => publishedUrl ? [publishedUrl] : []));
  const automaticHeaderLinks = sitePages.flatMap(({ name, publishedUrl, showInNavigation }) =>
    publishedUrl && showInNavigation ? [{ label: name, href: publishedUrl }] : []);

  const select = (form: Form, fieldName?: string) => {
    if (fieldName === undefined && activeFormId === form.id) return;
    cms.dispatch(fieldName === undefined
      ? { type: 'forms:set-active-form-id', value: form.id }
      : { type: 'forms:set-active-field-name', value: { formId: form.id, fieldName } });
  };

  return (
    <div className="mb-4 w-full">
      {pages && pages.length > 0 && (
        <label className="dalayon-outline-page w-full">
          Page
          <select className="w-full rounded border border-gray-200 bg-white px-3 py-2" value={activePage ?? ''}
            onChange={(event) => {
              const page = pages.find(({ path }) => path === event.target.value);
              if (!page || page.path === activePage) return;
              if (forms.some(({ tinaForm }) => tinaForm.dirty) &&
                !window.confirm('Leave this preview and discard unsaved changes?')) return;
              previewState = undefined;
              window.location.hash = '/~' + page.url;
            }}
          >
            {!pages.some(({ path }) => path === activePage) && <option value="" disabled>Choose a page</option>}
            <optgroup label="Pages">
              {sitePages.map(({ name, path }) => <option key={path} value={path}>{name}</option>)}
            </optgroup>
            {caseStudies.length > 0 && (
              <optgroup label="Case studies">
                {caseStudies.map(({ name, path }) => <option key={path} value={path}>{name}</option>)}
              </optgroup>
            )}
          </select>
        </label>
      )}
      {template && (
        <PageSettings key={templateId} form={template.tinaForm} active={activeFormId === templateId} disclosures={disclosures}
          activeFieldName={template.activeFieldName} openTemplate={() => select(template.tinaForm, pageSettingsPath)} />
      )}
      <SectionOutline groups={groups} activeFormId={activeFormId} publishedPaths={publishedPaths}
        automaticHeaderLinks={automaticHeaderLinks} disclosures={disclosures} select={select} />
    </div>
  );
}

const pageSettingsPath = '_pageSettings';
const pageControlsField: AnyField = { name: '_pageControls', component: PageControls };
const sectionSettingsField: AnyField = { name: '_sectionSettings', component: SectionSettings };

function findTemplateForm<T extends { tinaForm: Form }>(forms: T[]) {
  return forms.find(({ tinaForm }) => pageGroupLabel(tinaForm.id) === 'Template');
}

export function withPageControls(form: Form) {
  const sectionIndex = form.fields.findIndex(({ name }) => name === 'sections');
  if (sectionIndex === -1) return form;

  const getActiveField = form.getActiveField.bind(form);
  // Tina uses the resolved field group for its fields, focus, and breadcrumbs.
  form.getActiveField = (fieldName) => {
    const group = getActiveField(fieldName === pageSettingsPath ? '' : fieldName);
    if (fieldName?.startsWith('sections.') && group !== form) {
      return { ...group, fields: [{ ...sectionSettingsField, label: group.label }, ...group.fields] };
    }
    const fields = group === form ? group.fields.slice(sectionIndex + 1) : group.fields;
    return { ...group, fields: [pageControlsField, ...fields] };
  };
  return form;
}

function SectionSettings({ tinaForm, field }: { tinaForm: Form; field: AnyField }) {
  const cms = useCMS();
  const template = findTemplateForm(cms.state.forms);
  const header = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    header.current?.scrollIntoView({ block: 'start', inline: 'nearest' });
  }, []);

  return (
    <div ref={header} className="mb-5 w-full border-b border-gray-200 pb-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <button type="button" className="rounded px-2 py-1 text-blue-700 hover:bg-gray-100"
          onClick={() => cms.dispatch({ type: 'forms:set-active-field-name', value: { formId: tinaForm.id, fieldName: '' } })}>
          <span aria-hidden="true">← </span>Page outline
        </button>
        {template && (
          <button type="button" className="rounded px-2 py-1 text-blue-700 hover:bg-gray-100" onClick={() => cms.dispatch({
            type: 'forms:set-active-field-name', value: { formId: template.tinaForm.id, fieldName: pageSettingsPath },
          })}>Page settings</button>
        )}
      </div>
      <h2 className="px-2 text-base font-semibold">{field.label}</h2>
    </div>
  );
}

function PageSettings({ form, active, activeFieldName, openTemplate, disclosures }: {
  form: Form; active: boolean; activeFieldName?: string | null; openTemplate: () => void; disclosures: Map<string, boolean>;
}) {
  const id = useId();
  const fields = form.fields.slice(0, form.fields.findIndex(({ name }) => name === 'sections'));
  const settingsFocus = active && (activeFieldName === pageSettingsPath || fields.some(({ name }) => name === activeFieldName));
  const [open, setOpen] = useDisclosureState(disclosures, pageSettingsPath, settingsFocus);

  useEffect(() => {
    if (settingsFocus) setOpen(true);
  }, [activeFieldName, settingsFocus, setOpen]);

  if (fields.length === 0) return null;
  const expanded = active && open;

  return (
    <section className="dalayon-page-settings w-full">
      <button type="button" className="dalayon-outline-toggle dalayon-page-settings-toggle"
        aria-expanded={expanded} aria-controls={id} onClick={() => {
          if (active) setOpen(!open);
          else openTemplate();
        }}>
        <Chevron /> <strong>Page settings</strong>
      </button>
      <Disclosure id={id} open={expanded}>
        {active && (
          <FieldsBuilder form={form} fields={fields} activeFieldName={expanded ? activeFieldName ?? undefined : undefined} />
        )}
      </Disclosure>
    </section>
  );
}
