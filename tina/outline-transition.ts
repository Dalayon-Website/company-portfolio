type OutlineHandoff = {
  route: string;
  groupId?: string;
  snapshot: HTMLElement;
  settings?: HTMLElement;
  outline?: HTMLElement;
  focusSelector?: string;
  settingsReady?: boolean;
  revealed: boolean;
  dispose: () => void;
};

let handoff: OutlineHandoff | undefined;

export function holdEditorOutline(route: string, group?: { id: string; opensSettings: boolean }, source?: HTMLElement) {
  if (group && handoff?.route === route && handoff.groupId === group.id && !handoff.revealed) return;
  handoff?.dispose();
  if (!/^#\/~\/_cms\/(?:home|header|footer|settings|work|(?:pages|blog|work)\/.+?)(?:[?#].*)?$/.test(route)) return;

  const outline = source ?? document.querySelector<HTMLElement>('.dalayon-outline-slot');
  const formView = outline?.parentElement;
  const sidebar = formView?.parentElement;
  if (!outline?.isConnected || !formView || !sidebar) return;

  // Tina remounts the form view when the page or active group changes.
  const snapshot = formView.cloneNode(false) as HTMLElement;
  snapshot.className = 'dalayon-outline-handoff';
  snapshot.style.insetBlockStart = `${formView.offsetTop}px`;
  for (const child of formView.children) {
    if (!child.matches('.dalayon-editor-form, .h-16')) snapshot.append(child.cloneNode(true));
  }
  hideSnapshotFromInteraction(snapshot);

  const frozenOutline = snapshot.querySelector<HTMLElement>('.dalayon-outline-slot');
  if (!frozenOutline) return;
  frozenOutline.className = 'dalayon-outline-handoff-content';
  const pagePickerSelector = '.dalayon-outline-page > select';
  const picker = outline.querySelector<HTMLSelectElement>(pagePickerSelector);
  const frozenPicker = frozenOutline.querySelector<HTMLSelectElement>(pagePickerSelector);
  if (picker && frozenPicker) frozenPicker.value = picker.value;
  const focusSelector = group ? groupFocusSelector(outline) : picker === document.activeElement ? pagePickerSelector : undefined;
  sidebar.append(snapshot);
  frozenOutline.scrollTop = outline.scrollTop;
  const liveSettings = formView.querySelector<HTMLElement>(':scope > .dalayon-editor-form');
  const retainedSettings = liveSettings ? retainSettings(liveSettings, group?.opensSettings === true) : undefined;

  const listener = new AbortController();
  const timer = window.setTimeout(dispose, 6000);
  handoff = { route, groupId: group?.id, snapshot, settings: retainedSettings, focusSelector, revealed: false, dispose };
  window.addEventListener('hashchange', () => {
    if (window.location.hash !== route) dispose();
  }, { signal: listener.signal });

  function dispose() {
    snapshot.remove();
    retainedSettings?.remove();
    listener.abort();
    window.clearTimeout(timer);
    if (handoff?.snapshot === snapshot) handoff = undefined;
  }
}

export function revealEditorOutline(route: string, outline: HTMLElement, activeFormId: string | null, templateReady: boolean) {
  const pending = handoff;
  if (!pending || pending.route !== route) return false;
  if (pending.groupId ? pending.groupId !== activeFormId : !templateReady) return false;
  pending.outline = outline;
  revealHandoff(pending);
  return true;
}

export function hasRetainedSettings(formId: string) {
  return handoff?.groupId === formId && Boolean(handoff.settings);
}

export function revealEditorSettings(formId: string) {
  const pending = handoff;
  if (pending?.groupId !== formId || !pending.settings) return;
  pending.settingsReady = true;
  revealHandoff(pending);
}

export function captureSettingsPanel(panel: HTMLElement | null) {
  const live = panel?.closest<HTMLElement>('.dalayon-editor-form');
  if (!live) return;
  const snapshot = prepareSettingsSnapshot(live);
  if (!snapshot) return;

  return () => {
    snapshot.mount();
    const remove = () => snapshot.element.remove();
    void fadeSnapshot(snapshot.element).finished.then(remove, remove);
    return snapshot.element;
  };
}

function revealHandoff(pending: OutlineHandoff) {
  if (pending.revealed || !pending.outline || (pending.settings && !pending.settingsReady)) return;
  pending.revealed = true;
  if (pending.focusSelector && document.activeElement === document.body) {
    pending.outline.querySelector<HTMLElement>(pending.focusSelector)?.focus({ preventScroll: true });
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) pending.dispose();
  else {
    const snapshots = pending.settings ? [pending.snapshot, pending.settings] : [pending.snapshot];
    void Promise.allSettled(snapshots.map((snapshot) => fadeSnapshot(snapshot).finished)).then(pending.dispose);
  }
}

function fadeSnapshot(snapshot: HTMLElement) {
  return snapshot.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-out', fill: 'forwards' });
}

function groupFocusSelector(outline: HTMLElement) {
  const focused = document.activeElement;
  if (!focused || !outline.contains(focused)) return;
  if (focused.matches('.dalayon-outline-edit')) return '.dalayon-outline-edit[aria-current="true"]';
  if (focused.matches('.dalayon-outline-heading > button')) return '.dalayon-outline-heading > button[aria-current="true"]';
  if (focused.matches('.dalayon-page-settings-toggle')) return '.dalayon-page-settings-toggle';
}

function hideSnapshotFromInteraction(snapshot: HTMLElement) {
  snapshot.inert = true;
  snapshot.setAttribute('aria-hidden', 'true');
  snapshot.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
}

function prepareSettingsSnapshot(live: HTMLElement) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const sidebar = live.parentElement?.parentElement;
  const openPanel = '[data-dalayon-settings-panel="open"]';
  if (!sidebar || !live.querySelector(openPanel)) return;

  const settings = live.cloneNode(true) as HTMLElement;
  const panel = settings.querySelector<HTMLElement>(openPanel)!;
  const formSelector = ':scope > [data-test^="form:"]';
  const scrollTop = live.querySelector(formSelector)?.scrollTop ?? 0;
  const selects = live.querySelectorAll('select');
  settings.querySelectorAll('select').forEach((select, index) => {
    Array.from(select.options).forEach((option, optionIndex) => {
      option.selected = selects[index].options[optionIndex].selected;
    });
  });
  settings.classList.add('dalayon-settings-handoff');
  hideSnapshotFromInteraction(settings);
  settings.removeAttribute('role');
  settings.removeAttribute('aria-labelledby');
  settings.style.pointerEvents = 'none';
  settings.querySelector('[data-dalayon-settings-actions]')?.removeAttribute('data-dalayon-settings-actions');
  panel.removeAttribute('data-dalayon-settings-panel');

  return { element: settings, panel, mount() {
    sidebar.append(settings);
    const scroller = settings.querySelector(formSelector);
    if (scroller) scroller.scrollTop = scrollTop;
  } };
}

function retainSettings(live: HTMLElement, opensSettings: boolean) {
  const snapshot = prepareSettingsSnapshot(live);
  if (!snapshot) return;

  // The live panel owns its state. Reserve its width while both groups have settings open.
  const { element: settings } = snapshot;
  settings.toggleAttribute('data-dalayon-keep-settings-width', opensSettings);
  snapshot.mount();
  if (opensSettings) return settings;
  settings.getBoundingClientRect();
  snapshot.panel.dataset.dalayonSettingsPanel = 'closing';
  void Promise.allSettled(settings.getAnimations().map(({ finished }) => finished)).then(() => settings.remove());
}
