import type { TinaCMS } from 'tinacms';
import { canReplayPreviewEdit, isPreviewSaving, replayPreviewEdit, watchPreviewHistory } from './preview-history';
import { installPreviewSaveFeedback, previewSaveStyles } from './preview-save';
import { attachPreviewInspector } from './preview-inspector';
import { outlineItemLabel } from './section-outline';

const previewModes = [
  { value: 'desktop', label: 'Desktop', description: 'Fill the available preview width' },
  { value: 'mobile', label: 'Mobile', description: 'Preview at 390 px wide or the available width' },
] as const;

type PreviewMode = typeof previewModes[number]['value'];

const historyActions = [
  { value: 'undo', label: 'Undo', shortcut: 'Z', icon: 'M8 5 4 9l4 4M4 9h10a4 4 0 0 1 0 8h-2' },
  { value: 'redo', label: 'Redo', shortcut: 'Y', icon: 'm16 5 4 4-4 4m4-4H10a4 4 0 0 0 0 8h2' },
] as const;

const textControls = [
  'input:not([type])', 'input:is([type="text"], [type="search"], [type="email"], [type="url"], [type="tel"], [type="password"], [type="number"])',
  'textarea', '[contenteditable]:not([contenteditable="false"])', '[role="textbox"]',
].join(', ');

const viewportStyles = `
[data-dalayon-preview-viewport] {
  display: flex;
  flex-direction: column;
}

[data-dalayon-preview-viewport] > :is(#tina-iframe, [data-dalayon-link-preview]) {
  flex: 1 1 0;
  min-block-size: 0;
  block-size: auto;
  inline-size: 100%;
}

[data-dalayon-preview-viewport="mobile"] { background: #ebeff5; }
[data-dalayon-preview-viewport="mobile"] > :is(#tina-iframe, [data-dalayon-link-preview]) {
  align-self: center;
  inline-size: min(100%, 390px);
  box-shadow: 0 0 0 1px #d8dce5;
}

[data-dalayon-preview-viewport][data-dalayon-link-open] > #tina-iframe { display: none; }

[data-dalayon-link-preview] {
  display: flex;
  flex-direction: column;
  background: #fff;
}

[data-dalayon-link-preview] > iframe {
  flex: 1 1 0;
  min-block-size: 0;
  width: 100%;
  border: 0;
}

[data-dalayon-link-address] {
  flex: 0 1 32rem;
  min-width: 0;
  padding: 4px 8px;
  border: 1px solid #d8dce5;
  border-radius: 4px;
  color: #30394d;
  font: 12px/1.5 system-ui, sans-serif;
}

[data-dalayon-link-preview] > p {
  margin: 0;
  padding: 5px 10px;
  color: #545d71;
  font: 12px/1.5 system-ui, sans-serif;
}

[data-dalayon-preview-toolbar] {
  flex: none;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  border-bottom: 1px solid #d8dce5;
  background: #f8f9fc;
}

[data-dalayon-preview-modes],
[data-dalayon-preview-history] {
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  border: 1px solid #d8dce5;
  border-radius: 6px;
  background: #fff;
}

[data-dalayon-preview-toolbar] button {
  min-block-size: 27px;
  padding: 2px 10px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: #545d71;
  cursor: pointer;
  font: 600 12px/1.35 system-ui, sans-serif;
}

[data-dalayon-preview-history] button,
[data-dalayon-preview-toolbar] [data-dalayon-preview-inspector] {
  display: inline-grid;
  place-items: center;
  inline-size: 30px;
  padding-inline: 0;
}

[data-dalayon-preview-toolbar] [data-dalayon-preview-inspector] {
  inline-size: 33px;
  min-block-size: 33px;
  border: 1px solid #d8dce5;
  border-radius: 6px;
  background: #fff;
}

[data-dalayon-preview-toolbar] button:enabled:hover { background: #eef3fa; }
[data-dalayon-preview-toolbar] button:disabled { color: #9aa2b3; cursor: default; }
[data-dalayon-preview-toolbar] button[aria-pressed="true"] { background: #e4effe; color: #244f8f; }
[data-dalayon-preview-toolbar] button:focus-visible { outline: 2px solid #244f8f; outline-offset: 1px; }
`;

let initialized = false;

export function installPreviewToolbar(cms: TinaCMS) {
  if (typeof document === 'undefined' || initialized) return;
  const root = document.getElementById('root');
  if (!root) return;
  initialized = true;

  const styles = document.createElement('style');
  styles.textContent = viewportStyles + previewSaveStyles;
  document.head.append(styles);

  const toolbar = document.createElement('div');
  toolbar.dataset.dalayonPreviewToolbar = '';
  const inspectorButton = iconButton('Preview inspector', 'M7 3H6a3 3 0 0 0-3 3v1m14-4h1a3 3 0 0 1 3 3v1M3 16v2a3 3 0 0 0 3 3h2m13-4v1a3 3 0 0 1-3 3h-1M8 8l3 10 2-4 4-2-9-4Z');
  inspectorButton.dataset.dalayonPreviewInspector = '';
  inspectorButton.setAttribute('aria-controls', 'tina-iframe');
  inspectorButton.setAttribute('aria-keyshortcuts', 'Control+Shift+I Meta+Shift+I');
  inspectorButton.addEventListener('click', toggleInspector);
  toolbar.append(inspectorButton);

  const group = document.createElement('div');
  group.dataset.dalayonPreviewModes = '';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Preview size');
  toolbar.append(group);

  let mode: PreviewMode = 'desktop';
  let inspecting = true;
  let frame: HTMLIFrameElement | null = null;
  let host: HTMLElement | null = null;
  let inspector: ReturnType<typeof attachPreviewInspector>;
  let detachPreview: (() => void) | undefined;
  let closeLinkPreview: (() => void) | undefined;
  const buttons = previewModes.map(({ value, label, description }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.title = description;
    button.setAttribute('aria-controls', 'tina-iframe');
    button.addEventListener('click', () => {
      mode = value;
      updateMode();
    });
    group.append(button);
    return { value, button };
  });

  const history = document.createElement('div');
  history.dataset.dalayonPreviewHistory = '';
  history.setAttribute('role', 'group');
  history.setAttribute('aria-label', 'Edit history');
  toolbar.append(history);
  const historyButtons = historyActions.map(({ value, label, shortcut, icon }) => {
    const button = iconButton(label, icon);
    button.title = label + ' (Ctrl+' + shortcut + ')';
    button.setAttribute('aria-keyshortcuts', 'Control+' + shortcut + ' Meta+' + shortcut);
    button.addEventListener('click', () => replayEdit(value));
    history.append(button);
    return { value, button };
  });
  const saveFeedback = installPreviewSaveFeedback(cms, toolbar);
  watchPreviewHistory(() => {
    for (const { value, button } of historyButtons) button.disabled = !canReplayPreviewEdit(value);
    saveFeedback.update(isPreviewSaving());
  });

  function replayEdit(direction: typeof historyActions[number]['value']) {
    const form = replayPreviewEdit(direction);
    if (!form) return false;

    const { activeFormId, forms } = cms.state;
    const activeField = forms.find(({ tinaForm }) => tinaForm.id === activeFormId)?.activeFieldName;
    const itemPath = activeField?.match(/^sections\.\d+(?:\.[^.]+\.\d+)*/)?.[0];
    if (activeFormId !== form.id || (itemPath && !outlineItemLabel(form, itemPath))) {
      cms.dispatch({ type: 'forms:set-active-field-name', value: { formId: form.id, fieldName: '' } });
    }
    return true;
  }

  function updateInspector() {
    inspectorButton.setAttribute('aria-pressed', String(inspecting));
    inspectorButton.title = (inspecting ? 'Turn inspector off' : 'Turn inspector on') + ' (Ctrl+Shift+I)';
    inspector?.update();
  }

  function toggleInspector() {
    inspecting = !inspecting;
    if (inspecting && cms.state.sidebarDisplayState === 'closed') {
      cms.dispatch({ type: 'sidebar:set-display-state', value: 'openOrFull' });
    }
    updateInspector();
  }

  function handleShortcut(event: KeyboardEvent) {
    if (!toolbar.isConnected || !window.location.hash.startsWith('#/~/') ||
      !(event.ctrlKey || event.metaKey) || event.altKey || event.defaultPrevented || event.isComposing) return;

    const target = event.target as Element | null;
    if (target?.closest?.('[role="dialog"], #modal-root')) return;
    const key = event.key.toLowerCase();
    if (key === 'i' && event.shiftKey) {
      event.preventDefault();
      if (!event.repeat) toggleInspector();
      return;
    }

    if (target?.closest?.(textControls)) return;
    const direction = key === 'z' ? (event.shiftKey ? 'redo' : 'undo') : key === 'y' && !event.shiftKey ? 'redo' : undefined;
    if (direction && replayEdit(direction)) event.preventDefault();
  }

  function openLinkPreview(link: HTMLAnchorElement) {
    const viewport = host;
    if (!viewport) return;
    closeLinkPreview?.();

    const panel = document.createElement('section');
    panel.dataset.dalayonLinkPreview = '';
    panel.setAttribute('aria-label', 'Link preview');
    const bar = document.createElement('div');
    bar.dataset.dalayonPreviewToolbar = '';
    const back = document.createElement('button');
    back.type = 'button';
    back.textContent = 'Back to editing';
    const address = document.createElement('input');
    address.dataset.dalayonLinkAddress = '';
    address.readOnly = true;
    address.value = link.href;
    address.setAttribute('aria-label', 'Destination address');
    bar.append(back, address);
    panel.append(bar);

    const destination = document.createElement('iframe');
    destination.title = 'Link destination';
    if (link.origin !== window.location.origin) {
      destination.setAttribute('sandbox', 'allow-scripts allow-forms');
      destination.referrerPolicy = 'no-referrer';
      const message = document.createElement('p');
      message.textContent = 'If this site blocks embedded previews, copy its address above.';
      panel.append(message);
    }
    destination.src = link.href;
    panel.append(destination);

    closeLinkPreview = () => {
      panel.remove();
      viewport.removeAttribute('data-dalayon-link-open');
      closeLinkPreview = undefined;
    };
    back.addEventListener('click', () => {
      closeLinkPreview?.();
      if (link.isConnected) link.focus({ preventScroll: true });
      else inspectorButton.focus();
    });

    // Keep the live Tina iframe mounted so the sidebar retains its forms and unsaved edits.
    viewport.append(panel);
    viewport.setAttribute('data-dalayon-link-open', '');
    back.focus();
  }

  function attachFrame() {
    detachPreview?.();
    inspector = undefined;
    const doc = frame?.contentDocument;
    if (doc) {
      const currentInspector = attachPreviewInspector(
        doc,
        () => inspecting,
        () => cms.state.sidebarDisplayState === 'open',
        () => cms.state.forms.some(({ tinaForm }) => tinaForm.dirty),
        openLinkPreview,
      );
      inspector = currentInspector;
      doc.addEventListener('keydown', handleShortcut);
      detachPreview = () => {
        doc.removeEventListener('keydown', handleShortcut);
        currentInspector?.dispose();
      };
    } else {
      detachPreview = undefined;
    }
    updateInspector();
  }

  function updateMode() {
    if (host) host.dataset.dalayonPreviewViewport = mode;
    for (const { value, button } of buttons) button.setAttribute('aria-pressed', String(value === mode));
  }

  function mountToolbar() {
    const nextFrame = root?.querySelector<HTMLIFrameElement>('iframe#tina-iframe') ?? null;
    const nextHost = nextFrame?.parentElement ?? null;
    if (host && host !== nextHost) {
      closeLinkPreview?.();
      delete host.dataset.dalayonPreviewViewport;
    }
    if (frame !== nextFrame) {
      closeLinkPreview?.();
      frame?.removeEventListener('load', attachFrame);
      frame = nextFrame;
      frame?.addEventListener('load', attachFrame);
      attachFrame();
    }
    host = nextHost;

    // Leave Tina's iframe in place so changing its size preserves the live editing connection.
    if (!host) toolbar.remove();
    else if (toolbar.parentElement !== host) host.prepend(toolbar);
    updateMode();
  }

  const observer = new MutationObserver(() => {
    if (frame?.isConnected && frame.parentElement === host && toolbar.parentElement === host) return;
    mountToolbar();
  });
  document.addEventListener('keydown', handleShortcut);
  window.addEventListener('hashchange', () => {
    closeLinkPreview?.();
    saveFeedback.reset();
  });
  updateInspector();
  observer.observe(root, { childList: true, subtree: true });
  mountToolbar();
}

function iconButton(label: string, icon: string) {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', label);
  button.innerHTML = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icon}" /></svg>`;
  return button;
}
