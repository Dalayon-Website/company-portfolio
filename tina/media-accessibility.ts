const focusable = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]';

export function installMediaAccessibility(root: HTMLElement, signal: AbortSignal) {
  let reader: HTMLElement | undefined;
  let close: HTMLElement | undefined;
  let opener: HTMLElement | undefined;
  let lastTrigger: HTMLElement | undefined;

  root.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>('a, button, [role="button"]') : null;
    if (!reader && target) lastTrigger = target;
  }, { capture: true, signal });

  document.addEventListener('keydown', (event) => {
    if (!reader?.isConnected || !close || document.querySelector('dialog[open]')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close.click();
    } else if (event.target === close && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      close.click();
    } else if (event.key === 'Tab') {
      const elements = Array.from(reader.querySelectorAll<HTMLElement>(focusable)).filter((item) => item.getClientRects().length > 0);
      const active = document.activeElement;
      const first = elements[0];
      const last = elements.at(-1);
      if ((!reader.contains(active) || (event.shiftKey ? active === first : active === last)) && first) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    }
  }, { capture: true, signal });

  return () => {
    if (reader?.isConnected) return;
    if (reader) {
      reader = close = undefined;
      const target = opener?.getClientRects().length ? opener : root.querySelector<HTMLElement>('button[aria-label="Open navigation menu"]');
      target?.focus();
    }
    const heading = Array.from(root.querySelectorAll<HTMLHeadingElement>('#modal-root h2')).find((element) => element.textContent === 'Media Manager');
    const header = heading?.parentElement;
    close = header?.querySelector<HTMLElement>(':scope > .ml-auto.cursor-pointer') ?? undefined;
    if (!heading || !close || !header?.parentElement) return;
    opener = lastTrigger;
    reader = header.parentElement;
    heading.id = 'dalayon-media-manager-heading';
    reader.setAttribute('role', 'dialog');
    reader.setAttribute('aria-modal', 'true');
    reader.setAttribute('aria-labelledby', heading.id);
    close.setAttribute('role', 'button');
    close.setAttribute('aria-label', 'Close Media Manager');
    close.tabIndex = 0;
    close.focus();
  };
}
