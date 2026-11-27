import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { FieldsBuilder, useCMS, type AnyField, type Form } from 'tinacms';
import { contentPath, footerDocument, headerDocument, templatePreviewPath } from '../src/lib/editor-pages';
import { getHeroImagePosition } from '../src/lib/page-sections';
import { sectionImagePath } from '../src/lib/section-media';
import { useEditorPages } from './editor-pages';
import { Chevron, Disclosure, outlineItemLabel, SectionOutline, showSectionField, useDisclosureState } from './section-outline';
import { outlineStyles } from './section-outline-styles';
import { attachPreviewHover, attachPreviewSelection } from './preview-selection';

const pageGroupLabels = ['Header', 'Template', 'Footer'] as const;
const pageGroupIslands = {
  Header: ['header-group'],
  Template: ['home', 'site-page', 'project', 'blog'],
  Footer: ['footer-group'],
};

export function pageGroupLabel(formId: unknown) {
  const path = typeof formId === 'string' ? contentPath(formId) : undefined;
  if (!path) return undefined;
  if (path === headerDocument) return 'Header';
  if (path === footerDocument) return 'Footer';
  return templatePreviewPath(path) ? 'Template' : undefined;
}

function usePreviewHover(forms: { tinaForm: Form }[]) {
  const currentForms = useRef(forms);
  useLayoutEffect(() => { currentForms.current = forms; }, [forms]);

  useEffect(() => {
    const frame = document.querySelector<HTMLIFrameElement>('#tina-iframe');
    let dispose: (() => void) | undefined;
    const attach = () => {
      dispose?.();
      const doc = frame?.contentDocument;
      if (!doc?.head) return;

      dispose = attachPreviewHover(doc, (element) => {
        const island = element.closest('[data-tina-island]');
        const url = island?.getAttribute('data-tina-island');
        const group = pageGroupLabels.find((label) => pageGroupIslands[label].some((name) => url?.startsWith('/tina-island/' + name)));
        if (!group) return;
        const form = currentForms.current.find(({ tinaForm }) => pageGroupLabel(tinaForm.id) === group)?.tinaForm;
        if (!form) return;

        for (let target: Element | null = element; target && target !== island; target = target.parentElement) {
          const marker = target.getAttribute('data-dalayon-editor-target') ?? target.getAttribute('data-tina-field');
          const path = marker?.split('---')[1]?.match(/^[^.]+\.(sections\.\d+(?:\.[^.]+\.\d+)*)$/)?.[1];
          if (!path) continue;
          const name = outlineItemLabel(form, path);
          if (!name) continue;
          const editorTarget = target.closest(`[data-dalayon-editor-target=${JSON.stringify(marker)}]`) ?? target;
          return { target: editorTarget, name };
        }
      });
    };
    attach();
    frame?.addEventListener('load', attach);
    return () => {
      frame?.removeEventListener('load', attach);
      dispose?.();
    };
  }, []);
}

type GroupDraft = { values?: Record<string, unknown> };
type OutlineSelection = { formId: string; path: string };
let previewState: {
  route: string; drafts: Map<string, GroupDraft>; disclosures: Map<string, boolean>; selection?: OutlineSelection;
} | undefined;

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
  usePreviewHover(forms);
  const pages = useEditorPages();
  const state = getPreviewState(window.location.hash);
  const { disclosures } = state;
  const [selected, setSelected] = useState(state.selection);
  const template = findTemplateForm(forms);
  const templateId = template?.tinaForm.id;
  const activePage = typeof templateId === 'string' ? contentPath(templateId) : undefined;
  const caseStudies = pages?.filter(({ url }) => url.startsWith('/_cms/work/')) ?? [];
  const blogPosts = pages?.filter(({ url }) => url.startsWith('/_cms/blog/')) ?? [];
  const sitePages = pages?.filter(({ url }) => url === '/_cms/home' || url.startsWith('/_cms/pages/')) ?? [];
  const groups = pageGroupLabels.map((label) => {
    const form = forms.find(({ tinaForm }) => pageGroupLabel(tinaForm.id) === label)?.tinaForm;
    return { label, form, selectedPath: selected && selected.formId === form?.id && form.id === activeFormId ? selected.path : undefined };
  });
  const publishedPaths = pages && new Set(pages.flatMap(({ publishedUrl }) => publishedUrl ? [publishedUrl] : []));
  const automaticHeaderLinks = sitePages.flatMap(({ name, publishedUrl, showInNavigation }) =>
    publishedUrl && showInNavigation ? [{ label: name, href: publishedUrl }] : []);

  const select = (form: Form, fieldName?: string) => {
    if (fieldName === undefined && activeFormId === form.id) return;
    if (fieldName === '' && selected) {
      state.selection = undefined;
      setSelected(undefined);
    }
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
            {blogPosts.length > 0 && (
              <optgroup label="Blogs">
                {blogPosts.map(({ name, path }) => <option key={path} value={path}>{name}</option>)}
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
const settingsHeaderField: AnyField = { name: '_settingsHeader', component: SettingsHeader };

function findTemplateForm<T extends { tinaForm: Form }>(forms: T[]) {
  return forms.find(({ tinaForm }) => pageGroupLabel(tinaForm.id) === 'Template');
}

function isSettingsGroup(field: AnyField): field is AnyField & { fields: AnyField[] } {
  return field.type === 'object' && field.component === 'group' && !field.list && Array.isArray(field.fields);
}

function isWithin(path: string | null | undefined, parent: string) {
  return path === parent || path?.startsWith(parent + '.') === true;
}

type InlineSettings = {
  panelPath: string;
  activePath?: string | null;
  headerIndex?: number;
  hero?: boolean;
  slideIndex?: number;
};

function inlineSettingsFields(fields: AnyField[], settings: InlineSettings) {
  return fields.map((field) => isSettingsGroup(field) ? { ...field, component: SettingsAccordion, settings } : field);
}

export function withPageControls(form: Form) {
  const sectionIndex = form.fields.findIndex(({ name }) => name === 'sections');
  if (sectionIndex === -1) return form;

  // The custom outline edits this array even when Tina is showing no registered section fields.
  form.finalForm.registerField('sections', () => {}, {}, {
    isEqual: (previous: unknown, next: unknown) => JSON.stringify(previous) === JSON.stringify(next),
  });

  const bodyField = form.fields.find(({ name, type }) => name === 'body' && type === 'rich-text');
  const getActiveField = form.getActiveField.bind(form);
  // Tina uses the resolved field group for its fields, focus, and breadcrumbs.
  form.getActiveField = (fieldName) => {
    const sections = form.values?.sections;
    const storyIndex = bodyField && Array.isArray(sections)
      ? sections.findIndex((section) => section?._template === 'story')
      : -1;
    const storyPath = storyIndex >= 0 ? 'sections.' + storyIndex : null;
    let activePath = fieldName === 'body' && bodyField ? storyPath : fieldName;
    const sectionPath = activePath?.match(/^sections\.(\d+)(?:\.|$)/);
    const sectionRoot = sectionPath ? 'sections.' + sectionPath[1] : null;
    const section = sectionPath && sections?.[Number(sectionPath[1])];
    const headerPath = section?._template === 'header' ? sectionRoot : null;
    const heroPath = section?._template === 'hero' ? sectionRoot : null;
    const heroButtonPaths = heroPath ? ['buttonLabel', 'primaryHref', 'buttonStyle'].map((name) => heroPath + '.' + name) : [];
    if (headerPath && fieldName === headerPath + '.links') activePath = headerPath + '.menu';
    if (sectionRoot && section?._template === 'announcement' && section.messages?.[0] && fieldName === sectionRoot + '.text') {
      activePath = sectionRoot + '.messages.0.text';
    }
    const panelPath = activePath?.match(/^sections\.\d+(?:\.[^.]+\.\d+)*(?=\.|$)/)?.[0] ?? null;
    const blockRoot = panelPath !== sectionRoot ? panelPath : null;
    // A click in the preview can target a field inside an accordion.
    const panel = panelPath && activePath !== panelPath ? getActiveField(panelPath) : null;
    const showPanel = heroButtonPaths.includes(activePath ?? '') ||
      panel?.fields.some((field) => isSettingsGroup(field) && isWithin(activePath, field.name));
    const group = showPanel && panel ? panel : getActiveField(activePath === pageSettingsPath ? '' : activePath);
    const fieldRoot = activePath?.split('.')[0];
    if ((fieldRoot === 'sections' || fieldRoot === 'seo') && group !== form) {
      let fields = bodyField && activePath === storyPath ? [bodyField, ...group.fields] : group.fields;
      if (headerPath && panelPath === headerPath) {
        const linksPath = headerPath + '.links';
        const links = fields.find(({ name }) => name === linksPath);
        fields = fields.filter(({ name }) => name !== linksPath).map((field) =>
          links && field.name === headerPath + '.menu' ? { ...field, leadingFields: [links] } : field);
      }
      if (heroPath && panelPath === heroPath) {
        const leadingFields = fields.filter(({ name }) => heroButtonPaths.includes(name));
        fields = fields.filter(({ name }) => !heroButtonPaths.includes(name)).map((field) =>
          field.name === heroPath + '.buttons' ? { ...field, leadingFields } : field);
      }
      if (section && sectionRoot && panelPath === sectionRoot) {
        fields = fields.filter(({ name }) => showSectionField(section, name.slice(sectionRoot.length + 1)));
      }
      const slide = blockRoot?.match(/^sections\.(\d+)\.(messages|slides)\.(\d+)$/);
      const carousel = slide?.[2] === 'messages' && section?._template === 'announcement' ? 'announcement'
        : slide?.[2] === 'slides' && section?._template === 'slideshow' ? 'slideshow' : undefined;
      const slideSelection = carousel && slide ? slide[1] + '.' + slide[3] : undefined;
      if (panelPath) fields = inlineSettingsFields(fields, {
        panelPath, activePath, headerIndex: headerPath && sectionPath ? Number(sectionPath[1]) : undefined,
        hero: heroPath === panelPath,
        slideIndex: carousel === 'slideshow' && slide ? Number(slide[3]) : undefined,
      });
      return { ...group, fields: [{ ...settingsHeaderField, label: group.label, panelPath, carousel, slideSelection }, ...fields] };
    }
    const fields = group === form ? group.fields.slice(sectionIndex + 1).filter((field) => field !== bodyField) : group.fields;
    return { ...group, fields: [pageControlsField, ...fields] };
  };
  return form;
}

function SettingsAccordion({ tinaForm, field }: {
  tinaForm: Form;
  field: AnyField & { settings: InlineSettings; leadingFields?: AnyField[] };
}) {
  const cms = useCMS();
  const id = useId();
  const { settings } = field;
  const { panelPath, activePath, headerIndex, slideIndex } = settings;
  const secondRowField = field.name === panelPath + '.layout' ? 'rowDivider'
    : field.name === panelPath + '.colors' ? 'secondRow' : undefined;
  const watchSecondRow = headerIndex !== undefined && secondRowField !== undefined;
  const watchDisplay = field.name === panelPath + '.rotation';
  const watchPlayback = field.name === panelPath + '.playback';
  const relativeName = field.name.slice(panelPath.length + 1);
  const heroAccordion = settings.hero ? relativeName : '';
  const watchHero = ['layout', 'media', 'colors', 'colors.overlay'].includes(heroAccordion);
  const slideAccordion = slideIndex !== undefined ? relativeName : '';
  const watchSlide = slideIndex !== undefined && (slideAccordion === 'position' || slideAccordion === 'overlay');
  const sectionIndex = Number(panelPath.split('.')[1]);
  const { disclosures } = getPreviewState(window.location.hash);
  const targeted = isWithin(activePath, field.name) || field.leadingFields?.some(({ name }) => isWithin(activePath, name)) === true;
  const [open, setOpen] = useDisclosureState(disclosures, 'settings:' + tinaForm.id + ':' + field.name, targeted);
  const subscribe = useCallback((refresh: () => void) => watchSecondRow || watchDisplay || watchPlayback || watchHero || watchSlide
    ? tinaForm.subscribe(refresh, { values: true })
    : () => {}, [watchSecondRow, watchDisplay, watchPlayback, watchHero, watchSlide, tinaForm]);
  const selection = useSyncExternalStore(subscribe, () => {
    const section = tinaForm.values?.sections?.[sectionIndex];
    if (watchDisplay) return section?.rotation?.display;
    if (watchPlayback) return section?.playback?.autoRotate;
    if (watchSecondRow) return tinaForm.values?.sections?.[headerIndex]?.menu?.row;
    if (heroAccordion === 'layout' || heroAccordion === 'media') return getHeroImagePosition(section?.layout?.imagePosition);
    if (heroAccordion === 'colors') {
      return getHeroImagePosition(section?.layout?.imagePosition) === 'banner' &&
        Boolean(sectionImagePath(section?.media?.image) || sectionImagePath(section?.media?.mobileImage));
    }
    if (heroAccordion === 'colors.overlay') return section?.colors?.overlay?.mode ?? 'off';
    if (watchSlide) {
      const slide = section?.slides?.[slideIndex];
      const media = sectionImagePath(slide?.image) || sectionImagePath(slide?.mobileImage);
      const copy = slide?.heading?.trim() || slide?.text?.trim() || (slide?.buttonLabel?.trim() && slide?.href?.trim());
      if (section?.layout?.contentPosition === 'below' || !media || !copy) return false;
      return slideAccordion === 'overlay' ? slide?.overlay?.mode ?? 'default' : true;
    }
    return undefined;
  });

  useEffect(() => {
    if (targeted) setOpen(true);
  }, [activePath, targeted, setOpen]);

  if (watchSlide && selection === false) return null;

  const fields = (field.fields ?? []).filter(({ name }) => {
    if (watchSecondRow && name === secondRowField) return selection === 'bottom';
    if (watchDisplay && name === 'columns') return selection === 'grid';
    if (watchDisplay && (name === 'autoRotate' || name === 'interval' || name === 'hideArrows')) return selection !== 'grid';
    if (watchPlayback && name === 'interval') return selection === true;
    if (heroAccordion === 'layout' && ['minimumHeight', 'horizontalPosition', 'verticalPosition'].includes(name)) return selection === 'banner';
    if ((heroAccordion === 'layout' && name === 'alignment') || (heroAccordion === 'media' && name === 'ratio')) return selection !== 'banner';
    if (heroAccordion === 'colors' && name === 'overlay') return selection === true;
    if (heroAccordion === 'colors.overlay' || slideAccordion === 'overlay') {
      if (name === 'direction') return selection === 'gradient';
      if (name === 'color' || name === 'opacity') return selection === 'solid' || selection === 'gradient';
    }
    return true;
  });
  const children = [...(field.leadingFields ?? []), ...fields.map((nested) => ({ ...nested, name: field.name + '.' + nested.name }))];

  return (
    <div className="dalayon-settings-accordion">
      <button type="button" className="dalayon-outline-toggle dalayon-settings-accordion-toggle"
        aria-expanded={open} aria-controls={id} onClick={() => {
          setOpen(!open);
          if (open && targeted) cms.dispatch({
            type: 'forms:set-active-field-name', value: { formId: tinaForm.id, fieldName: panelPath },
          });
        }}>
        <Chevron /> <strong>{field.label}</strong>
      </button>
      <Disclosure id={id} open={open}>
        <div className="dalayon-settings-accordion-fields">
          {field.description && <p>{field.description}</p>}
          <FieldsBuilder form={tinaForm} fields={inlineSettingsFields(children, settings)}
            activeFieldName={open ? activePath ?? undefined : undefined} />
        </div>
      </Disclosure>
    </div>
  );
}

function SettingsHeader({ tinaForm, field }: { tinaForm: Form; field: AnyField }) {
  const cms = useCMS();
  usePreviewHover(cms.state.forms);
  const template = findTemplateForm(cms.state.forms);
  const header = useRef<HTMLDivElement>(null);
  const panelPath: string | null = field.panelPath;
  const group = pageGroupLabel(tinaForm.id);
  const carousel: 'announcement' | 'slideshow' | undefined = field.carousel;
  const slideSelection: string | undefined = field.slideSelection;
  const subscribe = useCallback((refresh: () => void) => tinaForm.subscribe(refresh, { values: true }), [tinaForm]);
  const name = useSyncExternalStore(subscribe, () => {
    return (panelPath && outlineItemLabel(tinaForm, panelPath)) || (typeof field.label === 'string' ? field.label : 'Section');
  });
  const previewName = useRef(name);
  const preview = useRef<ReturnType<typeof attachPreviewSelection>>(undefined);

  useEffect(() => {
    previewName.current = name;
    preview.current?.setLabel(name);
  }, [name]);

  useLayoutEffect(() => {
    header.current?.scrollIntoView({ block: 'start', inline: 'nearest' });
  }, []);

  useEffect(() => {
    if (!panelPath || !group) return;
    getPreviewState(window.location.hash).selection = { formId: tinaForm.id, path: panelPath };
    const frame = document.querySelector<HTMLIFrameElement>('#tina-iframe');
    const scope = pageGroupIslands[group].map((name) => `[data-tina-island^="/tina-island/${name}"]`).join(',');
    const suffix = JSON.stringify('.' + panelPath);
    const target = `[data-dalayon-editor-target$=${suffix}]`;
    const selector = `:is(${scope}) :is(${target}, [data-tina-field$=${suffix}]:not(${target} *))`;
    const selectionKey = carousel && carousel + 'Selection';
    const selectionEvent = 'dalayon:' + carousel + '-selection';
    const select = () => {
      const doc = frame?.contentDocument;
      if (!doc?.head) return;
      preview.current?.dispose();
      if (selectionKey && slideSelection) {
        doc.documentElement.dataset[selectionKey] = slideSelection;
        doc.dispatchEvent(new Event(selectionEvent));
      }
      const element = doc.querySelector(selector);
      const box = element?.getBoundingClientRect();
      if (box && (box.bottom <= 0 || box.top >= doc.documentElement.clientHeight)) {
        element?.scrollIntoView({ block: 'center' });
      }
      preview.current = attachPreviewSelection(doc, selector, previewName.current);
    };
    select();
    frame?.addEventListener('load', select);
    return () => {
      frame?.removeEventListener('load', select);
      preview.current?.dispose();
      preview.current = undefined;
      const doc = frame?.contentDocument;
      if (!selectionKey || !slideSelection || doc?.documentElement.dataset[selectionKey] !== slideSelection) return;
      delete doc.documentElement.dataset[selectionKey];
      doc.dispatchEvent(new Event(selectionEvent));
    };
  }, [carousel, group, panelPath, slideSelection, tinaForm.id]);

  return (
    <div ref={header} className="mb-5 w-full border-b border-gray-200 pb-3">
      <style>{outlineStyles}</style>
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
      <h2 className="px-2 text-base font-semibold">{group === 'Footer' || carousel === 'slideshow' ? name : field.label}</h2>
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
