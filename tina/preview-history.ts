import type { Form } from 'tinacms';

type Direction = 'undo' | 'redo';
type Values = Record<string, unknown>;
type Edit = {
  formId: string;
  before: Values;
  after: Values;
};

const historyLimit = 100;
type TrackedForm = { form: Form; values: Values; unsubscribe: () => void };

const forms = new Map<string, TrackedForm>();
const listeners = new Set<() => void>();
let route = '';
let undo: Edit[] = [];
let redo: Edit[] = [];
let typing: { edit: Edit; input: Element } | undefined;
let replaying = false;

function notify() {
  listeners.forEach((listener) => listener());
}

function syncRoute() {
  if (route === window.location.hash) return;
  route = window.location.hash;
  forms.forEach(({ unsubscribe }) => unsubscribe());
  forms.clear();
  undo = [];
  redo = [];
  typing = undefined;
  notify();
}

function isEmptyRichTextRoot(value: unknown) {
  if (!value || typeof value !== 'object' || !('type' in value) || value.type !== 'root' ||
    !('children' in value) || !Array.isArray(value.children)) return false;
  if (value.children.length === 0) return true;
  if (value.children.length !== 1) return false;

  const [paragraph] = value.children;
  if (paragraph?.type !== 'p' || !Array.isArray(paragraph.children) || paragraph.children.length !== 1) return false;
  const [text] = paragraph.children;
  return text?.text === '' && (text.type === undefined || text.type === 'text') &&
    Object.keys(paragraph).every((key) => key === 'type' || key === 'children' || key === 'id') &&
    Object.keys(text).every((key) => key === 'type' || key === 'text' || key === 'id');
}

function normalizeRichText(this: { type?: unknown; children?: unknown }, key: string, value: unknown) {
  if (key === 'id' && typeof this.type === 'string' && Array.isArray(this.children)) return undefined;
  return isEmptyRichTextRoot(value) ? undefined : value;
}

export function sameEditorValue(before: unknown, after: unknown) {
  if (before === after) return true;
  return JSON.stringify(before, normalizeRichText) === JSON.stringify(after, normalizeRichText);
}

function keepBlankRichTextPristine(form: Form) {
  const { finalForm } = form;
  const change = finalForm.change;
  finalForm.change = (name, value) => {
    if (isEmptyRichTextRoot(value)) {
      const field = finalForm.getFieldState(name);
      // Plate can emit an empty paragraph on mount. Keep the saved representation of a blank field.
      if (field && (field.value == null || field.value === '' || isEmptyRichTextRoot(field.value))) return;
      if (field && isEmptyRichTextRoot(field.initial)) value = field.initial;
    }
    change(name, value);
  };
}

function textField(name: string, active: unknown) {
  const input = document.activeElement;
  const editor = input?.closest('[contenteditable="true"]');
  if (editor && (name === 'body' || name === 'sections' || name === 'summary')) return editor;
  if (typeof active === 'string' && active.split('.')[0] === name && input?.matches(
    'input:not([type]), input[type="text"], input[type="number"], input[type="url"], input[type="email"], textarea',
  )) return input;
}

export function trackPreviewEdits(form: Form) {
  if (typeof window === 'undefined' || !window.location.hash.startsWith('#/~/')) return form;
  keepBlankRichTextPristine(form);
  syncRoute();
  const formId = String(form.id);
  forms.get(formId)?.unsubscribe();
  if (typing?.edit.formId === formId) typing = undefined;

  // A group can have pending edits while its fields are unmounted in the sidebar.
  const fields = form.fields.map(({ name }) => name);
  const registeredFields = new Set(form.finalForm.getRegisteredFields());
  for (const name of fields) {
    if (registeredFields.has(name)) continue;
    form.finalForm.registerField(name, () => {}, {}, {
      isEqual: sameEditorValue,
    });
  }

  let baseline = form.initialValues;
  const tracked: TrackedForm = { form, values: form.values ?? {}, unsubscribe: () => {} };
  forms.set(formId, tracked);
  let saving = form.submitting;
  tracked.unsubscribe = form.subscribe(({ values, initialValues, active, submitting }) => {
    const before = tracked.values;
    tracked.values = values;
    const reinitialized = baseline !== initialValues;
    baseline = initialValues;
    if (saving !== submitting) {
      saving = submitting;
      typing = undefined;
      notify();
    }
    if (reinitialized && typing?.edit.formId === formId) typing = undefined;
    if (replaying || reinitialized || before === values || route !== window.location.hash) return;

    const changed = fields.filter((name) => !sameEditorValue(before[name], values[name]));
    if (!changed.length) return;
    const edit: Edit = { formId, before: {}, after: {} };
    for (const name of changed) {
      edit.before[name] = before[name];
      edit.after[name] = values[name];
    }

    const input = changed.length === 1 ? textField(changed[0], active) : undefined;
    if (input && typing?.input === input && undo.at(-1) === typing.edit && typing.edit.formId === formId) {
      typing.edit.after = edit.after;
      const [name] = changed;
      if (sameEditorValue(typing.edit.before[name], typing.edit.after[name])) {
        undo.pop();
        typing = undefined;
      }
    } else {
      undo.push(edit);
      if (undo.length > historyLimit) undo.shift();
      typing = input ? { edit, input } : undefined;
    }
    redo = [];
    notify();
  }, { values: true, initialValues: true, active: true, submitting: true });

  const reset = form.finalForm.reset;
  form.finalForm.reset = (...args) => {
    // Tina's rich-text field wraps reset to refresh its editor. History has already set the values.
    if (replaying) return;
    if (forms.get(formId) !== tracked || route !== window.location.hash) return reset(...args);
    undo = undo.filter((edit) => edit.formId !== formId);
    redo = redo.filter((edit) => edit.formId !== formId);
    if (typing?.edit.formId === formId) typing = undefined;
    replaying = true;
    try {
      return reset(...args);
    } finally {
      tracked.values = form.finalForm.getState().values;
      replaying = false;
      notify();
    }
  };
  notify();
  return form;
}

function historyStack(direction: Direction) {
  return direction === 'undo' ? undo : redo;
}

export function isPreviewSaving() {
  return route === window.location.hash && Array.from(forms.values()).some(({ form }) => form.submitting);
}

export function canReplayPreviewEdit(direction: Direction) {
  const next = historyStack(direction).at(-1);
  return route === window.location.hash && Boolean(next && forms.has(next.formId)) && !isPreviewSaving();
}

export function replayPreviewEdit(direction: Direction) {
  if (!canReplayPreviewEdit(direction)) return;
  const stack = historyStack(direction);
  const edit = stack.at(-1)!;
  const tracked = forms.get(edit.formId)!;
  const { form } = tracked;
  const target = direction === 'undo' ? edit.before : edit.after;
  typing = undefined;
  replaying = true;

  try {
    form.finalForm.batch(() => {
      for (const [name, value] of Object.entries(target)) {
        const initialValue = form.initialValues[name];
        form.change(name, sameEditorValue(initialValue, value) ? initialValue : value);
      }
    });
    if ('body' in target || 'sections' in target || 'summary' in target) form.finalForm.reset();
    stack.pop();
    historyStack(direction === 'undo' ? 'redo' : 'undo').push(edit);
  } finally {
    // Tina can defer notifications until the affected group's form is visible.
    tracked.values = form.finalForm.getState().values;
    replaying = false;
    notify();
  }
  return form;
}

export function watchPreviewHistory(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('hashchange', syncRoute);
  document.addEventListener('focusout', (event) => {
    if (typing?.input === event.target) typing = undefined;
  });
  syncRoute();
  listener();
}
