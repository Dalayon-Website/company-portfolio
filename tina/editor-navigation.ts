import type { TinaCMS } from 'tinacms';
import { actionButton, createCollectionActionDialog } from './collection-actions';

let guard: ((navigate: () => void) => void) | undefined;

export function requestEditorNavigation(navigate: () => void) {
  if (guard) guard(navigate);
  else navigate();
}

export function protectEditorNavigation(root: HTMLElement, cms: TinaCMS, signal: AbortSignal) {
  const { dialog, heading, content } = createCollectionActionDialog('dalayon-unsaved-title');
  heading.textContent = 'Leave with unsaved changes?';
  const message = document.createElement('p');
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.className = 'text-sm text-gray-700';
  const controls = document.createElement('div');
  controls.className = 'flex flex-wrap justify-end gap-2';
  const stay = actionButton('Stay');
  const discard = actionButton('Discard and leave');
  const save = actionButton('Save and leave', 'rounded bg-blue-700 px-3 py-2 text-sm font-medium text-white');
  controls.append(stay, discard, save);
  content.className = 'grid gap-3 text-sm';
  content.append(message, status, controls);
  let saving = false;

  const dirtyForms = () => cms.state?.forms.map(({ tinaForm }) => tinaForm).filter((form) => form.dirty) ?? [];
  stay.onclick = () => dialog.close();
  dialog.addEventListener('cancel', (event) => { if (saving) event.preventDefault(); });
  dialog.addEventListener('close', () => { if (!dialog.open) dialog.remove(); });

  function request(navigate: () => void) {
    if (dialog.open) return;
    const forms = dirtyForms();
    if (!forms.length) {
      navigate();
      return;
    }

    // Tina's create form sends editors back to its collection on save.
    const creating = forms.some((form) => form.crudType === 'create');
    message.textContent = creating
      ? 'Stay and use Save to create this draft, or discard your changes.'
      : 'Save your changes before leaving, discard them, or keep editing.';
    save.hidden = creating;
    const submitting = forms.some((form) => form.submitting);
    discard.disabled = submitting;
    save.disabled = submitting || forms.some((form) => !form.valid);
    status.textContent = submitting ? 'A save is in progress. Stay to let it finish.'
      : save.disabled && !creating ? 'Stay and complete the required fields before saving.' : '';
    const leave = () => {
      dialog.close();
      navigate();
    };
    discard.onclick = () => {
      for (const form of forms) form.finalForm.reset();
      leave();
    };
    save.onclick = async () => {
      saving = true;
      stay.disabled = discard.disabled = save.disabled = true;
      status.textContent = 'Saving changes…';
      let complete = false;
      try {
        for (const form of forms) {
          if (form.dirty) await form.submit();
          if (form.dirty) break;
        }
        complete = !dirtyForms().length;
      } catch {
        // Tina reports the document error through its normal save feedback.
      } finally {
        saving = false;
        stay.disabled = discard.disabled = save.disabled = false;
      }
      if (complete) leave();
      else status.textContent = 'Some changes could not be saved. Stay to review the form or try again.';
    };
    document.body.append(dialog);
    dialog.showModal();
    stay.focus();
  }

  guard = request;
  signal.addEventListener('abort', () => {
    if (guard === request) guard = undefined;
    if (dialog.open) dialog.close();
  }, { once: true });

  root.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const target = event.target instanceof Element ? event.target : null;
    const anchor = target?.closest<HTMLAnchorElement>('a[href]:not([download])');
    const link = anchor && (!anchor.target || anchor.target === '_self') && anchor.origin === location.origin &&
      anchor.pathname === location.pathname && anchor.search === location.search && anchor.hash.startsWith('#/') ? anchor : null;
    const breadcrumb = target?.closest<HTMLButtonElement>('nav[data-slot="breadcrumb"] button[aria-label^="Back to "]');
    const destination = link && link.hash !== location.hash ? link : breadcrumb;
    if (!destination || !dirtyForms().length) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    request(() => destination.click());
  }, { capture: true, signal });

  window.addEventListener('beforeunload', (event) => {
    if (!dirtyForms().length) return;
    event.preventDefault();
  }, { signal });

  const entry = () => ({ hash: location.hash, index: window.navigation?.currentEntry?.index ?? history.state?.idx as number | undefined });
  let current = entry();
  let restore: { origin: typeof current; delta: number } | undefined;
  window.navigation?.addEventListener('currententrychange', (event) => {
    if (event.navigationType !== 'traverse') current = entry();
  }, { signal });
  window.addEventListener('popstate', (event) => {
    const next = entry();
    if (restore && next.hash === restore.origin.hash && next.index === restore.origin.index) {
      const { delta } = restore;
      restore = undefined;
      event.stopImmediatePropagation();
      if (!dialog.open) request(() => history.go(delta));
      return;
    }
    if (current.hash !== next.hash && dirtyForms().length && current.index !== undefined && next.index !== undefined) {
      const delta = next.index - current.index;
      if (delta) {
        // Restore the original entry before Tina's router can unmount the dirty forms.
        event.stopImmediatePropagation();
        restore = { origin: current, delta };
        history.go(-delta);
        return;
      }
    }
    if (next.hash !== current.hash && next.index === undefined && current.index !== undefined) {
      // Older browsers omit router state when a local hash link makes a new entry.
      history.replaceState({ ...history.state, idx: current.index + 1 }, '');
    }
    current = entry();
  }, { capture: true, signal });

  return () => {
    if (!restore) current = entry();
  };
}
