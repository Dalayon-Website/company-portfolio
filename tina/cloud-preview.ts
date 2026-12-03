import type { TinaCMS } from 'tinacms';

const path = '/_cms/session';
export const cloudPreviewReady = 'dalayon:cloud-preview-ready';
let signedOut = false;
let refreshing: Promise<void> | undefined;

type PreviewTokens = { id_token?: string; access_token?: string };

async function startCloudPreview(tokens: PreviewTokens | null | undefined) {
  // TinaCloud's redirect login can store only an access token.
  const token = tokens?.id_token ?? tokens?.access_token;
  if (!token) return false;
  const response = await fetch(path, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error('TinaCloud signed in, but the site could not open an authenticated preview.');
  window.dispatchEvent(new Event(cloudPreviewReady));
  return true;
}

export async function stopCloudPreview() {
  signedOut = true;
  await refreshing?.catch(() => {});
  await fetch(path, { method: 'DELETE' });
}

export function refreshCloudPreview(cms: TinaCMS) {
  const client = cms.api.tina;
  if (!client || client.isLocalMode || typeof window === 'undefined') return;
  client.onLogin = async ({ token }) => {
    await startCloudPreview(token);
    signedOut = false;
  };
  client.onLogout = stopCloudPreview;

  const refresh = () => {
    if (signedOut || refreshing) return;
    refreshing = (async () => {
      const tokens = await client.authProvider.getToken();
      if (signedOut || !await startCloudPreview(tokens)) return;
      const frame = document.querySelector<HTMLIFrameElement>('#tina-iframe');
      if (frame?.contentDocument?.querySelector('[data-dalayon-preview-sign-in]')) frame.contentWindow?.location.reload();
    })().catch(() => {}).finally(() => { refreshing = undefined; });
  };
  refresh();
  window.setInterval(refresh, 10 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

  cms.events.subscribe('alerts:add', ({ alert }) => {
    if (alert?.level !== 'success' || !['Document saved!', 'Document created!'].includes(alert.message)) return;
    const channel = new BroadcastChannel('dalayon-content-saved');
    channel.postMessage('refresh');
    channel.close();
    window.dispatchEvent(new Event('dalayon:cloud-content-saved'));
  });
}
