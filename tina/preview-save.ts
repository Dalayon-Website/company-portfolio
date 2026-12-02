import type { TinaCMS } from 'tinacms';

const minimumProgressTime = 240;
const confirmationTime = 2800;

export const previewSaveStyles = `
[data-dalayon-preview-toolbar] { position: relative; }

[data-dalayon-save-progress] {
  position: absolute;
  inset: auto 0 0;
  block-size: 3px;
  overflow: hidden;
  background: #dce8ff;
  pointer-events: none;
}

[data-dalayon-save-progress]::before {
  content: '';
  display: block;
  inline-size: 32%;
  block-size: 100%;
  background: #2563eb;
  animation: dalayon-save-progress 850ms ease-in-out infinite;
}

@keyframes dalayon-save-progress {
  from { transform: translateX(-65%); }
  to { transform: translateX(315%); }
}

[data-dalayon-save-status] {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  pointer-events: none;
}

[data-dalayon-save-status][data-visible] {
  z-index: 2;
  inset-block-start: calc(100% + 0.5rem);
  inset-inline-start: 50%;
  inline-size: max-content;
  block-size: auto;
  max-inline-size: calc(100% - 1rem);
  transform: translateX(-50%);
  clip-path: none;
  padding: 0.45rem 0.85rem;
  border-radius: 999px;
  background: #182231;
  box-shadow: 0 2px 8px #17202d33;
  color: #fff;
  font: 600 13px/1.35 system-ui, sans-serif;
}

@media (prefers-reduced-motion: reduce) {
  [data-dalayon-save-progress]::before { inline-size: 100%; animation: none; }
}
`;

export function installPreviewSaveFeedback(cms: TinaCMS, toolbar: HTMLElement) {
  const progress = document.createElement('div');
  progress.dataset.dalayonSaveProgress = '';
  progress.setAttribute('aria-hidden', 'true');
  progress.hidden = true;

  const status = document.createElement('div');
  status.dataset.dalayonSaveStatus = '';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-atomic', 'true');
  toolbar.append(progress, status);

  let saving = false;
  let started: number | undefined;
  let confirmed = false;
  let progressTimer: number | undefined;
  let confirmationTimer: number | undefined;

  function hideStatus() {
    status.removeAttribute('data-visible');
    status.textContent = '';
  }

  function reset() {
    window.clearTimeout(progressTimer);
    window.clearTimeout(confirmationTimer);
    progress.hidden = true;
    hideStatus();
    saving = false;
    started = undefined;
    confirmed = false;
  }

  function finish() {
    if (started === undefined) return;
    window.clearTimeout(progressTimer);
    progressTimer = window.setTimeout(() => {
      progress.hidden = true;
      started = undefined;
      if (confirmed) {
        status.textContent = 'Changes saved';
        status.setAttribute('data-visible', '');
        confirmationTimer = window.setTimeout(hideStatus, confirmationTime);
      } else hideStatus();
      confirmed = false;
    }, Math.max(0, minimumProgressTime - (performance.now() - started)));
  }

  cms.events.subscribe('alerts:add', ({ alert }) => {
    if (started === undefined || !toolbar.isConnected) return;
    if (alert?.level === 'error' && alert.title === 'Save Failed') confirmed = false;
    if (alert?.level !== 'success' || alert.message !== 'Document saved!') return;

    confirmed = true;
    cms.alerts.dismiss(alert);
    if (!saving) finish();
  });

  return {
    update(next: boolean) {
      if (saving === next) return;
      saving = next;
      if (next) {
        window.clearTimeout(progressTimer);
        window.clearTimeout(confirmationTimer);
        started = performance.now();
        confirmed = false;
        hideStatus();
        status.textContent = 'Saving changes';
        progress.hidden = false;
      } else finish();
    },
    reset,
  };
}
