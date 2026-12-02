import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { FieldsBuilder, Input, Select, useCMS, type AnyField, type FieldRenderProps, type Form } from 'tinacms';
import { contentPath, footerDocument, headerDocument, templatePreviewPath } from '../src/lib/editor-pages';
import { getHeroImagePosition } from '../src/lib/page-sections';
import { normalizeSectionPadding, sectionPaddingMax, sectionPaddingNames, sectionTypographyNames } from '../src/lib/section-layout';
import { sectionImagePath } from '../src/lib/section-media';
import { editorTemplateUrl, navigateEditorPage, useEditorPages } from './editor-pages';
import { sameEditorValue } from './preview-history';
import { VisibilityBadge } from './publishing-status';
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
        const form = (group === 'Template' ? findTemplateForm(currentForms.current)
          : currentForms.current.find(({ tinaForm }) => pageGroupLabel(tinaForm.id) === group))?.tinaForm;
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

  // A development reload can recreate Tina's forms for the same page.
  if (previous) {
    const current = form.values ?? {};
    const fields = new Set([...Object.keys(current), ...Object.keys(previous)]);
    form.finalForm.batch(() => {
      for (const field of fields) {
        if (!sameEditorValue(current[field], previous[field])) form.change(field, previous[field]);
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
  const templateUrl = editorTemplateUrl(window.location.hash);
  const activePage = typeof templateId === 'string' ? contentPath(templateId) : pages?.find(({ url }) => url === templateUrl)?.path;
  const hasUnsavedChanges = () => forms.some(({ tinaForm }) => tinaForm.dirty);
  const caseStudies = pages?.filter(({ url }) => url.startsWith('/_cms/work/')) ?? [];
  const blogPosts = pages?.filter(({ url }) => url.startsWith('/_cms/blog/')) ?? [];
  const sitePages = pages?.filter(({ url }) => url === '/_cms/home' || url.startsWith('/_cms/pages/')) ?? [];
  const groups = pageGroupLabels.map((label) => {
    const form = (label === 'Template' ? template : forms.find(({ tinaForm }) => pageGroupLabel(tinaForm.id) === label))?.tinaForm;
    return {
      label, form,
      selectedPath: selected && selected.formId === form?.id && form.id === activeFormId ? selected.path : undefined,
      selectFallback: label === 'Template' && !form
        ? () => navigateEditorPage({ url: templateUrl }, hasUnsavedChanges(), { reloadCurrent: true })
        : undefined,
    };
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
              navigateEditorPage(page, hasUnsavedChanges());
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
      <SectionOutline key={state.route} groups={groups} activeFormId={activeFormId} publishedPaths={publishedPaths}
        automaticHeaderLinks={automaticHeaderLinks} disclosures={disclosures} select={select} />
    </div>
  );
}

const pageSettingsPath = '_pageSettings';
const pageControlsField: AnyField = { name: '_pageControls', component: PageControls };
const settingsHeaderField: AnyField = { name: '_settingsHeader', component: SettingsHeader };

function findTemplateForm<T extends { tinaForm: Form }>(forms: T[]) {
  const { hash } = window.location;
  if (!hash.startsWith('#/~/')) return forms.find(({ tinaForm }) => pageGroupLabel(tinaForm.id) === 'Template');
  const url = editorTemplateUrl(hash);
  return forms.find(({ tinaForm }) => {
    const path = contentPath(String(tinaForm.id));
    return path && templatePreviewPath(path) === url;
  });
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
  featuredWork?: boolean;
  blogPosts?: boolean;
  slideIndex?: number;
};

function inlineSettingsFields(fields: AnyField[], settings: InlineSettings) {
  return fields.map((field) => isSettingsGroup(field) ? { ...field, component: SettingsAccordion, settings } : field);
}

function editorSettingsGroup(panelPath: string, name: string, label: string, leadingFields: AnyField[], defaultOpen = false) {
  return { name: panelPath + '._' + name, label, type: 'object', component: 'group', fields: [], leadingFields, defaultOpen } satisfies AnyField;
}

function sectionPaddingFields(fields: AnyField[], sectionPath: string, template: string) {
  const paddingSource = template === 'footer' || template === 'utilities' ? 'spacing' : 'layout';
  const source = fields.find((field) => field.name === sectionPath + '.' + paddingSource);
  if (!source || !isSettingsGroup(source)) return fields;

  const paddingFields = source.fields.filter((field) => sectionPaddingNames.some((name) => field.name === name || field.name === name + 'Pixels'));
  if (!paddingFields.length) return fields;
  const controls = paddingFields.map((field) => ({
    ...field, name: source.name + '.' + field.name,
    component: field.name.endsWith('Pixels') ? PaddingRange : field.component,
  }));
  const padding = { ...editorSettingsGroup(sectionPath, 'padding', 'Padding', controls, template === 'slideshow'), paddingSource };
  const remaining = source.fields.filter((field) => !paddingFields.includes(field));
  return fields.flatMap((field) => field !== source ? [field] : [...(remaining.length ? [{ ...field, fields: remaining }] : []), padding]);
}

function slideshowSettingsFields(fields: AnyField[], sectionPath: string) {
  const layout = fields.find((field) => field.name === sectionPath + '.layout');
  const navigation = fields.find((field) => field.name === sectionPath + '.playback');
  const padding = fields.find((field) => field.name === sectionPath + '._padding');
  if (!layout || !navigation || !isSettingsGroup(layout) || !isSettingsGroup(navigation)) return fields;

  const typography = (field: AnyField) => sectionTypographyNames.includes(field.name);
  return [
    ...layout.fields.filter((field) => !typography(field)).map((field) => ({ ...field, name: layout.name + '.' + field.name })),
    { ...navigation, defaultOpen: true, fields: navigation.fields.map((field) => field.name === 'navigation'
      ? { ...field, component: SlideshowNavigation } : field) },
    { ...layout, fields: layout.fields.filter(typography) },
    ...(padding ? [padding] : []),
    ...fields.filter((field) => field !== layout && field !== navigation && field !== padding),
  ];
}

function orderSettings(fields: AnyField[], order: string[]) {
  const rank = (field: AnyField) => {
    const index = order.indexOf(field.name.slice(field.name.lastIndexOf('.') + 1));
    return index === -1 ? order.length : index;
  };
  return [...fields].sort((a, b) => rank(a) - rank(b));
}

function splitSettingsGroup(fields: AnyField[], panelPath: string, source: string, name: string, label: string, names: string[]) {
  return fields.flatMap((field) => {
    if (field.name !== panelPath + '.' + source || !isSettingsGroup(field)) return [field];
    const moved = field.fields.filter((child) => names.includes(child.name));
    if (!moved.length) return [field];
    const remaining = field.fields.filter((child) => !moved.includes(child));
    const group = editorSettingsGroup(panelPath, name, label, moved.map((child) => ({ ...child, name: field.name + '.' + child.name })));
    return [...(remaining.length ? [{ ...field, fields: remaining }] : []), group];
  });
}

function appearanceSettings(fields: AnyField[], panelPath: string, announcement: boolean) {
  const names = announcement ? ['layout', 'colors'] : ['layout', 'spacing', 'colors'];
  const groups = fields.filter((field) => names.some((name) => field.name === panelPath + '.' + name)).filter(isSettingsGroup);
  if (!groups.length) return fields;
  const all = groups.flatMap((group) => group.fields.map((field) => ({ ...field, name: group.name + '.' + field.name })));
  const layout = announcement ? [] : all.filter((field) => /\.(sectionWidth|contentGap)$/.test(field.name));
  const appearance = orderSettings(all.filter((field) => !layout.includes(field)),
    ['headerWidth', 'background', 'customBackground', 'divider', 'dividerStyle', 'text', 'customText', 'columns']);
  return [...fields.filter((field) => !groups.some((group) => group === field)), ...orderSettings(layout, ['sectionWidth', 'contentGap']),
    editorSettingsGroup(panelPath, 'appearance', 'Appearance', appearance)];
}

const sectionSettingsOrder: Record<string, string[]> = {
  hero: ['media', '_mobileMedia', '_content', 'buttons', 'layout', '_typography', 'colors', '_padding'],
  slide: ['_image', '_content', '_button', '_buttonColors', 'position', 'typography', 'colors', 'overlay'],
  header: ['logo', 'menu', 'layout', '_typography', 'colors', '_padding'],
  announcement: ['rotation', '_appearance', '_typography', '_padding'],
  footer: ['_content', '_links', 'sectionWidth', 'contentGap', '_appearance', '_typography', '_padding'],
  contact: ['_content', 'form', '_links', 'layout', '_typography', '_padding'],
  posts: ['blogCategoryFilter', '_content', 'layout', 'blogCard', '_typography', 'colors', '_padding'],
  video: ['video', 'videoCaption', '_content', 'layout', '_typography', 'colors', '_padding'],
  work: ['projectCategoryFilter', '_content', 'layout', '_typography', '_padding'],
  listing: ['projectCategoryFilter', '_content', 'layout', '_typography', '_padding'],
};
const defaultSettingsOrder = ['_image', 'video', '_content', '_button', '_links', 'layout', '_typography', 'colors', '_padding'];

function organizeEditorFields(fields: AnyField[], panelPath: string, template?: string) {
  fields = splitSettingsGroup(fields, panelPath, 'layout', 'typography', 'Typography', sectionTypographyNames);
  if (template === 'video') {
    fields = fields.map((field) => field.name === panelPath + '.video' ? { ...field, defaultOpen: true } : field);
  }
  if (template === 'hero') {
    fields = splitSettingsGroup(fields, panelPath, 'media', 'mobileMedia', 'Mobile media', ['mobileImage']);
  }
  if (template === 'slide') {
    fields = splitSettingsGroup(fields, panelPath, 'colors', 'buttonColors', 'Button colors',
      ['buttonBackground', 'buttonText', 'buttonBorder', 'buttonHoverBackground', 'buttonHoverText', 'buttonHoverBorder']);
  }
  if (template === 'announcement' || template === 'footer' || template === 'utilities') {
    fields = appearanceSettings(fields, panelPath, template === 'announcement');
  }
  fields = fields.map((field) => field.name === panelPath + '.layout' && isSettingsGroup(field)
    ? { ...field, fields: orderSettings(field.fields,
      ['projectLayout', 'blogLayout', 'blogMobileCarousel', 'desktopColumns', 'mobileColumns', 'projectLimit',
        'showColumnHeading', 'columnAlignment', 'mobileColumnAlignment', 'columnVerticalAlignment', 'columnGap', 'columnRowGap', 'columnAppearance',
        'blogMobileCardSize', 'blogColumnGap', 'blogRowGap', 'blogCarouselIcon', 'blogCarouselIconShape',
        'showRowHeading', 'rowOrder', 'rowMobileOrder', 'rowImageWidth', 'rowImageRatio', 'rowAlignment',
        'mobileRowAlignment', 'rowVerticalAlignment', 'rowGap', 'rowMediaGap',
        'marqueeDirection', 'marqueeSpeed', 'marqueeGap', 'showMarqueeHeading', 'openFirstQuestion', 'showQuestionBorders',
        'imagePosition', 'mobileImagePosition', 'direction', 'alignment', 'mobileAlignment', 'imageRatio', 'columnContentGap', 'horizontalPosition',
        'verticalPosition', 'mediaWidth', 'contentGap', 'sectionWidth', 'minimumHeight']) } : field);

  const priorityLists = ['slides', 'messages', 'photos', 'blocks', 'marqueeBlocks', 'questions', 'columns', 'rows'];
  const groups = [
    { name: 'image', label: 'Image', fields: ['image', 'mobileImage', 'imageRatio', 'alt', 'caption'], open: true },
    { name: 'content', label: 'Content', fields: ['heading', 'eyebrow', 'body', 'text', 'supportingText', 'question', 'answer', 'hideLogo'], open: true },
    { name: 'button', label: 'Button', fields: ['buttonLabel', 'primaryHref', 'href', 'linkSlide', 'buttonStyle'], open: false },
    { name: 'links', label: 'Links', fields: ['label', 'href', 'email', 'links', 'socialLinks'], open: true },
  ];
  const editing = (field: AnyField, names: string[]) => field.component !== 'hidden' &&
    (field.name === 'body' && names.includes('body') || names.some((name) => field.name === panelPath + '.' + name));
  const lists = fields.filter((field) => field.list && (editing(field, priorityLists) || field.label === 'Menu'));
  let remaining = fields.filter((field) => !lists.includes(field));
  const hasButton = remaining.some((field) => editing(field, ['buttonLabel']));
  const grouped = groups.flatMap(({ name, label, fields: names, open }) => {
    if (name === 'button' && !hasButton) return [];
    const controls = remaining.filter((field) => editing(field, names));
    remaining = remaining.filter((field) => !controls.includes(field));
    return controls.length ? [editorSettingsGroup(panelPath, name, label, orderSettings(controls, names), open)] : [];
  });
  const visibility = remaining.find((field) => field.name === panelPath + '.hidden');
  const settings = [...grouped, ...remaining.filter((field) => field !== visibility)];
  const order = sectionSettingsOrder[template === 'utilities' ? 'footer' : template ?? ''] ?? defaultSettingsOrder;
  return [...lists, ...(template === 'slideshow' ? settings : orderSettings(settings, order)), ...(visibility ? [visibility] : [])];
}

function PaddingRange({ field, input }: FieldRenderProps<number, HTMLInputElement> & { field: AnyField }) {
  const [draft, setDraft] = useState<string | null>(null);
  const label = typeof field.label === 'string' ? field.label : 'Padding';
  const pixels = normalizeSectionPadding(input.value);
  const bounds = { min: 0, max: sectionPaddingMax, step: 1 };

  return (
    <div className="dalayon-padding-field">
      <div className="dalayon-padding-range">
        <input type="range" {...bounds} name={input.name + '.range'} value={pixels}
          aria-label={label} aria-valuetext={pixels + ' pixels'} onFocus={input.onFocus} onBlur={input.onBlur}
          onChange={(event) => input.onChange(event.currentTarget.valueAsNumber)} />
        <Input type="number" {...bounds} name={input.name} value={draft ?? pixels} aria-label={label + ' in pixels'}
          onFocus={input.onFocus} onBlur={(event) => { setDraft(null); input.onBlur(event); }}
          onChange={(event) => {
            const { value, valueAsNumber } = event.currentTarget;
            setDraft(value);
            if (Number.isFinite(valueAsNumber)) input.onChange(normalizeSectionPadding(valueAsNumber));
          }} />
        <span aria-hidden="true">px</span>
      </div>
    </div>
  );
}

const slideshowNavigationValues = {
  arrows: { none: 'arrows', dots: 'both', counter: 'arrows-counter' },
  none: { none: 'none', dots: 'dots', counter: 'counter' },
} as const;

function SlideshowNavigation({ input }: FieldRenderProps<string, HTMLSelectElement>) {
  const value = input.value || 'both';
  const icons = ['arrows', 'both', 'arrows-counter'].includes(value) ? 'arrows' : 'none';
  const pagination = ['both', 'dots'].includes(value) ? 'dots' : ['arrows-counter', 'counter'].includes(value) ? 'counter' : 'none';
  const iconsName = input.name + '.icons';
  const paginationName = input.name + '.pagination';

  return (
    <div className="w-full px-2 mb-5 grid gap-4">
      <div className="dalayon-setting-row">
        <label htmlFor={iconsName} className="block mb-2 text-xs font-semibold text-gray-700">Icons</label>
        <Select name={iconsName} options={[{ value: 'arrows', label: 'Chevrons' }, { value: 'none', label: 'None' }]}
          input={{ name: iconsName, value: icons, onFocus: input.onFocus, onBlur: input.onBlur,
            onChange: (event) => input.onChange(slideshowNavigationValues[event.target.value === 'arrows' ? 'arrows' : 'none'][pagination]) }} />
      </div>
      <div className="dalayon-setting-row">
        <label htmlFor={paginationName} className="block mb-2 text-xs font-semibold text-gray-700">Pagination</label>
        <Select name={paginationName} options={[{ value: 'none', label: 'None' }, { value: 'dots', label: 'Dots' }, { value: 'counter', label: 'Counter' }]}
          input={{ name: paginationName, value: pagination, onFocus: input.onFocus, onBlur: input.onBlur,
            onChange: ({ target: { value } }) => input.onChange(slideshowNavigationValues[icons][value === 'dots' || value === 'counter' ? value : 'none']) }} />
      </div>
    </div>
  );
}

export function withPageControls(form: Form) {
  const sectionIndex = form.fields.findIndex(({ name }) => name === 'sections');
  if (sectionIndex === -1) return form;

  // The custom outline edits this array even when Tina is showing no registered section fields.
  form.finalForm.registerField('sections', () => {}, {}, {
    isEqual: sameEditorValue,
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
        fields = sectionPaddingFields(fields, sectionRoot, section._template);
        if (section._template === 'slideshow') fields = slideshowSettingsFields(fields, sectionRoot);
      }
      const slide = blockRoot?.match(/^sections\.(\d+)\.(messages|slides)\.(\d+)$/);
      const carousel = slide?.[2] === 'messages' && section?._template === 'announcement' ? 'announcement'
        : slide?.[2] === 'slides' && section?._template === 'slideshow' ? 'slideshow' : undefined;
      const slideSelection = carousel && slide ? slide[1] + '.' + slide[3] : undefined;
      const template = panelPath === sectionRoot ? section?._template : carousel === 'slideshow' ? 'slide' : undefined;
      if (panelPath) fields = inlineSettingsFields(organizeEditorFields(fields, panelPath, template), {
        panelPath, activePath, headerIndex: headerPath && sectionPath ? Number(sectionPath[1]) : undefined,
        hero: heroPath === panelPath,
        featuredWork: template === 'work',
        blogPosts: template === 'posts',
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
  field: AnyField & { settings: InlineSettings; leadingFields?: AnyField[]; defaultOpen?: boolean; paddingSource?: 'layout' | 'spacing' };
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
  const { paddingSource } = field;
  const relativeName = field.name.slice(panelPath.length + 1);
  const watchVideo = relativeName === 'video';
  const heroAccordion = settings.hero ? relativeName : '';
  const watchHero = ['layout', 'media', 'colors', 'colors.overlay'].includes(heroAccordion);
  const watchFeaturedWork = settings.featuredWork && relativeName === 'layout';
  const watchBlogLayout = settings.blogPosts && relativeName === 'layout';
  const slideOverlay = slideIndex !== undefined && relativeName === 'overlay';
  const sectionIndex = Number(panelPath.split('.')[1]);
  const { disclosures } = getPreviewState(window.location.hash);
  const targeted = isWithin(activePath, field.name) || field.leadingFields?.some(({ name }) => isWithin(activePath, name)) === true;
  const [open, setOpen] = useDisclosureState(disclosures, 'settings:' + tinaForm.id + ':' + field.name, targeted || field.defaultOpen === true);
  const subscribe = useCallback((refresh: () => void) => watchSecondRow || watchDisplay || watchPlayback || paddingSource || watchHero || watchFeaturedWork || watchBlogLayout || watchVideo || slideOverlay
    ? tinaForm.subscribe(refresh, { values: true })
    : () => {}, [watchSecondRow, watchDisplay, watchPlayback, paddingSource, watchHero, watchFeaturedWork, watchBlogLayout, watchVideo, slideOverlay, tinaForm]);
  const selection = useSyncExternalStore(subscribe, () => {
    const section = tinaForm.values?.sections?.[sectionIndex];
    if (watchVideo) return section?.video?.source ?? 'auto';
    if (watchDisplay) return section?.rotation?.display;
    if (watchPlayback) {
      const playback = section?.playback;
      return [playback?.autoRotate ? 'on' : 'off', playback?.navigation || 'both', playback?.controlsPosition || 'overlay',
        playback?.hidePlayPause ? 'hidden' : 'shown'].join(':');
    }
    if (paddingSource) return sectionPaddingNames.filter((name) => section?.[paddingSource]?.[name] === 'custom').join(' ');
    if (watchSecondRow) return tinaForm.values?.sections?.[headerIndex]?.menu?.row;
    if (watchFeaturedWork) return section?.layout?.projectLayout ?? 'grid';
    if (watchBlogLayout) return [section?.layout?.blogLayout || 'grid', section?.layout?.blogMobileCarousel ? 'on' : 'off',
      section?.layout?.blogCarouselIcon || 'arrows'].join(':');
    if (heroAccordion === 'layout' || heroAccordion === 'media') return getHeroImagePosition(section?.layout?.imagePosition);
    if (heroAccordion === 'colors') {
      return getHeroImagePosition(section?.layout?.imagePosition) === 'banner' &&
        Boolean(sectionImagePath(section?.media?.image) || sectionImagePath(section?.media?.mobileImage));
    }
    if (heroAccordion === 'colors.overlay') return section?.colors?.overlay?.mode ?? 'off';
    if (slideOverlay) return section?.slides?.[slideIndex]?.overlay?.mode ?? 'default';
    return undefined;
  });

  useEffect(() => {
    if (targeted) setOpen(true);
  }, [activePath, targeted, setOpen]);

  const [autoRotate, navigation, controlsPosition, playPause] = watchPlayback ? String(selection).split(':') : [];
  const [blogLayout, blogMobile, blogIcon] = watchBlogLayout ? String(selection).split(':') : [];
  const blogCarousel = blogLayout === 'carousel' || blogMobile === 'on';
  const customPadding = paddingSource ? String(selection).split(' ') : [];
  const fields = (field.fields ?? []).filter(({ name }) => {
    if (watchVideo && name === 'file') return selection === 'file';
    if (watchVideo && name === 'captions') return selection !== 'embed';
    if (watchSecondRow && name === secondRowField) return selection === 'bottom';
    if (watchDisplay && name === 'columns') return selection === 'grid';
    if (watchDisplay && (name === 'autoRotate' || name === 'interval' || name === 'hideArrows')) return selection !== 'grid';
    if (watchPlayback && (name === 'interval' || name === 'hidePlayPause')) return autoRotate === 'on';
    if (watchPlayback && name === 'controlsPosition') return navigation !== 'none' || (autoRotate === 'on' && playPause === 'shown');
    if (watchPlayback && name === 'arrowVisibility') {
      return controlsPosition !== 'below' && ['both', 'arrows', 'arrows-counter'].includes(navigation);
    }
    if (watchFeaturedWork && (name === 'desktopColumns' || name === 'mobileColumns')) return selection !== 'list';
    if (watchBlogLayout) {
      if (name === 'desktopColumns') return blogLayout !== 'editorial';
      if (name === 'mobileColumns') return blogLayout === 'grid' && !blogCarousel;
      if (name === 'blogMobileCarousel' || name === 'blogRowGap') return blogLayout !== 'carousel';
      if (name === 'blogMobileCardSize' || name === 'blogCarouselIcon') return blogCarousel;
      if (name === 'blogCarouselIconShape') return blogCarousel && blogIcon !== 'none';
    }
    if (heroAccordion === 'layout' && ['minimumHeight', 'horizontalPosition', 'verticalPosition'].includes(name)) return selection === 'banner';
    if ((heroAccordion === 'layout' && name === 'alignment') || (heroAccordion === 'media' && name === 'ratio')) return selection !== 'banner';
    if (heroAccordion === 'colors' && name === 'overlay') return selection === true;
    if (heroAccordion === 'colors.overlay' || slideOverlay) {
      if (name === 'direction') return selection === 'gradient';
      if (name === 'color' || name === 'opacity') return selection === 'solid' || selection === 'gradient';
    }
    return true;
  });
  const leadingFields = (field.leadingFields ?? []).filter(({ name }) => !paddingSource || !name.endsWith('Pixels') ||
    customPadding.includes(name.slice(name.lastIndexOf('.') + 1, -'Pixels'.length)));
  const children = [...leadingFields, ...fields.map((nested) => ({ ...nested, name: field.name + '.' + nested.name }))];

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
        <div className="dalayon-settings-accordion-fields dalayon-section-settings-fields">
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
    <div ref={header} data-section-settings-header={panelPath ? '' : undefined} className="mb-5 w-full border-b border-gray-200 pb-3">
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
  const helpId = useId();
  const [helpOpen, setHelpOpen] = useState(false);
  const fields = form.fields.slice(0, form.fields.findIndex(({ name }) => name === 'sections'));
  const showsVisibility = fields.some(({ name }) => name === 'draft');
  const subscribe = useCallback((refresh: () => void) => showsVisibility
    ? form.subscribe(refresh, { values: true, initialValues: true }) : () => {}, [form, showsVisibility]);
  const visibility = useSyncExternalStore(subscribe, () => {
    const published = form.values?.draft === false;
    const saved = form.initialValues?.draft === false;
    const status = published ? 'published' : 'draft';
    return published === saved ? status : status + '-unsaved';
  });
  const isArticle = fields.some(({ name }) => name === 'category');
  const settingsFocus = active && (activeFieldName === pageSettingsPath || fields.some(({ name }) => name === activeFieldName));
  const [open, setOpen] = useDisclosureState(disclosures, pageSettingsPath, settingsFocus);

  useEffect(() => {
    if (settingsFocus) setOpen(true);
  }, [activeFieldName, settingsFocus, setOpen]);

  if (fields.length === 0) return null;
  const expanded = active && open;

  return (
    <section className="dalayon-page-settings w-full">
      <div className="dalayon-page-settings-heading">
        <button type="button" className="dalayon-outline-toggle dalayon-page-settings-toggle"
          aria-expanded={expanded} aria-controls={id} onClick={() => {
            if (active) setOpen(!open);
            else openTemplate();
          }}>
          <Chevron /> <strong>Page settings</strong>
        </button>
        {showsVisibility && <VisibilityBadge published={visibility.startsWith('published')} pending={visibility.endsWith('-unsaved')} />}
        <button type="button" className="dalayon-page-settings-info" aria-label="About Page settings" aria-expanded={helpOpen}
          aria-controls={helpId} onClick={() => setHelpOpen(!helpOpen)}>i</button>
      </div>
      <p id={helpId} className="dalayon-page-settings-help" hidden={!helpOpen}>
        {isArticle ? 'Edit the title, content, visibility, author, category, and search listing here. Use Template to edit the page layout.'
          : 'Edit this page’s title and search settings, along with its visibility and navigation when available. Use Template to edit its sections.'}
      </p>
      <Disclosure id={id} open={expanded}>
        {active && (
          <div className="dalayon-settings-accordion-fields">
            <FieldsBuilder form={form} fields={fields} activeFieldName={expanded ? activeFieldName ?? undefined : undefined} />
          </div>
        )}
      </Disclosure>
    </section>
  );
}
