import React, { useCallback, useId, useRef, useState, useSyncExternalStore, type DragEvent, type RefObject } from 'react';
import type { AnyField, Form } from 'tinacms';
import { getAutomaticHeaderLinks, internalLinkPath, type SiteLink } from '../src/lib/site-links';
import { outlineStyles } from './section-outline-styles';

type Group = { label: string; form?: Form };
type SelectField = (form: Form, path?: string) => void;
type Item = Record<string, unknown> & { _template?: string };
type SectionTemplate = { label?: string; fields: AnyField[]; defaultItem?: Item | (() => Item) };
type Location = { formId: string; list: string; index: number };
type Drag = RefObject<Location | null>;
type PublishedPaths = ReadonlySet<string>;

export function useDisclosureState(states: Map<string, boolean>, key: string, initial: boolean) {
  const [open, setOpen] = useState(() => states.get(key) ?? initial);
  const toggle = useCallback((value: boolean) => {
    states.set(key, value);
    setOpen(value);
  }, [states, key]);
  return [open, toggle] as const;
}

export function Disclosure({ id, open, children }: { id: string; open: boolean; children: React.ReactNode }) {
  return (
    <div id={id} className="dalayon-outline-disclosure" data-open={open} inert={!open} aria-hidden={!open}>
      <div>{children}</div>
    </div>
  );
}

export function Chevron() {
  return (
    <svg className="dalayon-outline-chevron" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m6 4 4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function items(value: unknown): (Item | null)[] {
  return Array.isArray(value) ? value : [];
}

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function move(form: Form, path: string, from: number, to: number, count: number) {
  if (from >= 0 && from < count && to >= 0 && to < count && from !== to) form.mutators.move(path, from, to);
}

interface RowProps {
  form: Form;
  path: string;
  index: number;
  count: number;
  label: string;
  subtitle?: string;
  warning?: string;
  select: SelectField;
  drag: Drag;
  editable?: boolean;
  hidden?: boolean;
  children?: React.ReactNode;
}

function OutlineRow({ form, path, index, count, label, subtitle, warning, select, drag, editable = true, hidden = false, children }: RowProps) {
  const [isTarget, setTarget] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const actionsId = useId();
  const warningId = useId();
  const actionsButton = useRef<HTMLButtonElement>(null);
  const itemPath = path + '.' + index;
  const itemLabel = subtitle ? label + ' ' + subtitle : label;
  const isSameList = () => drag.current?.formId === form.id && drag.current?.list === path;
  const moveTo = (from: number, to: number) => {
    if (from === to) return;
    setActionsOpen(false);
    move(form, path, from, to, count);
    select(form, '');
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setTarget(false);
    if (isSameList() && drag.current) moveTo(drag.current.index, index);
    drag.current = null;
  };

  return (
    <li className="dalayon-outline-item" onKeyDown={(event) => {
      if (event.key !== 'Escape' || !actionsOpen) return;
      event.stopPropagation();
      setActionsOpen(false);
      actionsButton.current?.focus();
    }}>
      <div className="dalayon-outline-row" data-drop-target={isTarget} data-hidden={hidden}
        onDragOver={(event) => {
          if (!isSameList()) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = 'move';
          if (drag.current?.index !== index) setTarget(true);
        }}
        onDragLeave={() => setTarget(false)}
        onDrop={onDrop}
      >
        {count > 1 && (
          <span draggable aria-hidden="true" title="Drag to reorder" className="dalayon-outline-grip"
            onDragStart={(event) => {
              drag.current = { formId: form.id, list: path, index };
              event.dataTransfer.setData('text/plain', itemLabel);
              event.dataTransfer.effectAllowed = 'move';
            }}
            onDragEnd={() => { drag.current = null; setTarget(false); }}
          >⠿</span>
        )}
        <button type="button" disabled={!editable} aria-label={'Edit ' + itemLabel} className="dalayon-outline-edit"
          aria-describedby={warning ? warningId : undefined}
          onClick={() => select(form, itemPath)}
        >
          <span>{label}</span>
          {subtitle && <small>{subtitle}</small>}
          {warning && <small id={warningId} className="dalayon-outline-warning">{warning}</small>}
        </button>
        <button type="button" className="dalayon-outline-actions dalayon-outline-visibility"
          aria-label={(hidden ? 'Show ' : 'Hide ') + itemLabel} title={hidden ? 'Show on site' : 'Hide on site'}
          onClick={() => { form.change(itemPath + '.hidden', !hidden); select(form); }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z" />
            <circle cx="12" cy="12" r="2.5" />
            {hidden && <path d="m3 3 18 18" />}
          </svg>
        </button>
        <button type="button" ref={actionsButton} className="dalayon-outline-actions" aria-label={'Actions for ' + itemLabel}
          aria-expanded={actionsOpen} aria-controls={actionsId} onClick={() => setActionsOpen(!actionsOpen)}
        >⋯</button>
      </div>
      <Disclosure id={actionsId} open={actionsOpen}>
        <div className="dalayon-outline-row-menu">
          <button type="button" disabled={index === 0} onClick={() => { moveTo(index, index - 1); actionsButton.current?.focus(); }}>Move up</button>
          <button type="button" disabled={index === count - 1} onClick={() => { moveTo(index, index + 1); actionsButton.current?.focus(); }}>Move down</button>
          <button type="button" className="dalayon-outline-remove" onClick={() => {
            setActionsOpen(false);
            form.mutators.remove(path, index);
            select(form, '');
          }}>Remove</button>
        </div>
      </Disclosure>
      {children}
    </li>
  );
}

function NestedList({ section, sectionIndex, field, form, select, drag, publishedPaths, automaticHeaderLinks, disclosures }: {
  section: Item; sectionIndex: number; field: AnyField; form: Form; select: SelectField; drag: Drag; publishedPaths?: PublishedPaths;
  automaticHeaderLinks?: readonly SiteLink[]; disclosures: Map<string, boolean>;
}) {
  const id = useId();
  const path = 'sections.' + sectionIndex + '.' + field.name;
  const [open, setOpen] = useDisclosureState(disclosures, form.id + ':' + path, false);
  const blocks = items(section[field.name]);
  const label = typeof field.label === 'string' ? field.label : field.name;
  const singular = field.name === 'photos' ? 'Image' : 'Link';
  const automaticLinks = automaticHeaderLinks
    ? getAutomaticHeaderLinks(blocks.map(block => ({ label: text(block?.label), href: text(block?.href) })), automaticHeaderLinks)
    : [];
  return (
    <div className="dalayon-outline-nested">
      <button type="button" className="dalayon-outline-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <Chevron /> {label} <small>{blocks.length + automaticLinks.length}</small>
      </button>
      <Disclosure id={id} open={open}>
        <ol className="dalayon-outline-list">
          {blocks.map((block, index) => {
            if (!block) return null;
            const destination = internalLinkPath(text(block.href));
            const unavailable = field.name === 'links' && destination && publishedPaths && !publishedPaths.has(destination);
            return (
              <OutlineRow key={index} form={form} path={path} index={index} count={blocks.length}
                label={text(block.label) || text(block.caption) || text(block.alt) || singular + ' ' + (index + 1)}
                warning={unavailable ? 'Page unavailable' : undefined} select={select} drag={drag} hidden={block.hidden === true}
              />
            );
          })}
          {automaticLinks.map((link) => (
            <li key={link.href} className="dalayon-outline-row">
              <div className="dalayon-outline-edit">
                <span>{link.label}</span>
                <small>Automatic</small>
              </div>
              <button type="button" className="dalayon-outline-select" aria-label={'Add ' + link.label + ' to editable header links'}
                onClick={() => {
                  form.mutators.push(path, link);
                  select(form, path + '.' + blocks.length);
                }}
              >Add to list</button>
            </li>
          ))}
        </ol>
        <button type="button" className="dalayon-outline-add" aria-label={'Add ' + singular.toLowerCase() + ' to ' + label}
          onClick={() => {
            form.mutators.push(path, {});
            select(form, path + '.' + blocks.length);
          }}
        ><span aria-hidden="true">+</span> Add {singular.toLowerCase()}</button>
      </Disclosure>
    </div>
  );
}

function GroupOutline({ group, active, select, drag, publishedPaths, automaticHeaderLinks, disclosures }: {
  group: Group; active: boolean; select: SelectField; drag: Drag; publishedPaths?: PublishedPaths;
  automaticHeaderLinks: readonly SiteLink[]; disclosures: Map<string, boolean>;
}) {
  const { form, label } = group;
  const [open, setOpen] = useDisclosureState(disclosures, label, label === 'Template' || active);
  const [adding, setAdding] = useState(false);
  const listId = useId();
  const addId = useId();
  const addButton = useRef<HTMLButtonElement>(null);
  const subscribe = useCallback((refresh: () => void) => form
    ? form.subscribe(refresh, { values: true, dirty: true })
    : () => {}, [form]);
  const values = useSyncExternalStore(subscribe, () => form?.values);
  const sections = items(values?.sections);
  const field = form?.fields.find(({ name }) => name === 'sections');
  const templates: Record<string, SectionTemplate> = field?.templates ?? {};
  const isGlobal = label !== 'Template';

  return (
    <section className="dalayon-outline-group">
      <div className="dalayon-outline-heading">
        <button type="button" aria-expanded={open} aria-controls={listId} className="dalayon-outline-toggle"
          onClick={() => { setOpen(!open); setAdding(false); }}
        >
          <Chevron />
          <strong>{label}</strong>
          <small>{isGlobal ? 'Global' : 'Current page'}</small>
          {form?.dirty && <span className="sr-only">Unsaved changes</span>}
        </button>
        <button type="button" className="dalayon-outline-select" disabled={!form} aria-label={'Select ' + label}
          aria-current={active ? 'true' : undefined}
          onClick={() => { if (form) { select(form, ''); setOpen(true); } }}
        >{active ? 'Selected' : 'Select'}</button>
      </div>
      <Disclosure id={listId} open={open}>
        {form && (
          <div className="dalayon-outline-body">
            {sections.length === 0 && <p className="dalayon-outline-empty">No sections</p>}
            <ol className="dalayon-outline-list">
              {sections.map((section, index) => {
                if (!section) return null;
                const template = section._template ? templates[section._template] : undefined;
                const title = template?.label ?? 'Section ' + (index + 1);
                const summary = text(section.heading) || text(section.text);
                return (
                  <OutlineRow key={index} form={form} path="sections" index={index} count={sections.length}
                    label={title} subtitle={summary === title ? undefined : summary} select={select} drag={drag} editable={!!template} hidden={section.hidden === true}
                  >
                    {template?.fields.filter((item) => item.type === 'object' && item.list).map((item) => (
                      <NestedList key={item.name} field={item} section={section} sectionIndex={index} form={form} select={select}
                        drag={drag} publishedPaths={publishedPaths} disclosures={disclosures}
                        automaticHeaderLinks={label === 'Header' && section._template === 'header' && item.name === 'links' ? automaticHeaderLinks : undefined} />
                    ))}
                  </OutlineRow>
                );
              })}
            </ol>
            <div onKeyDown={(event) => {
              if (event.key !== 'Escape' || !adding) return;
              event.stopPropagation();
              setAdding(false);
              addButton.current?.focus();
            }}>
              <button type="button" ref={addButton} className="dalayon-outline-add" aria-label={'Add section to ' + label}
                aria-expanded={adding} aria-controls={addId} onClick={() => setAdding(!adding)}
              ><span aria-hidden="true">+</span> Add section</button>
              <Disclosure id={addId} open={adding}>
                <div className="dalayon-outline-section-menu" role="group" aria-label={'Section types for ' + label}>
                  {Object.entries(templates).map(([id, template]) => (
                    <button key={id} type="button" disabled={id === 'story' && sections.some((section) => section?._template === 'story')}
                      onClick={() => {
                        const defaults = typeof template.defaultItem === 'function' ? template.defaultItem() : template.defaultItem;
                        setAdding(false);
                        form.mutators.push('sections', { ...defaults, _template: id });
                        select(form, 'sections.' + sections.length);
                      }}
                    >{template.label ?? id}</button>
                  ))}
                </div>
              </Disclosure>
            </div>
          </div>
        )}
      </Disclosure>
    </section>
  );
}

export function SectionOutline({ groups, activeFormId, select, publishedPaths, automaticHeaderLinks, disclosures }: {
  groups: Group[]; activeFormId: string | null; select: SelectField; publishedPaths?: PublishedPaths;
  automaticHeaderLinks: readonly SiteLink[]; disclosures: Map<string, boolean>;
}) {
  const drag = useRef<Location | null>(null);
  return (
    <nav className="dalayon-outline" aria-label="Page outline">
      <style>{outlineStyles}</style>
      {groups.map((group) => (
        <GroupOutline key={group.label} group={group} active={!!group.form && group.form.id === activeFormId}
          select={select} drag={drag} publishedPaths={publishedPaths} automaticHeaderLinks={automaticHeaderLinks} disclosures={disclosures} />
      ))}
    </nav>
  );
}
