import { createHash } from 'node:crypto';
import { isUserAuthorized } from '@tinacms/auth';

export const previewCookie = '__Host-dalayon-editor';
const verified = new Map<string, number>();

export async function canPreview(authorization: string | undefined) {
  const clientID = import.meta.env.NEXT_PUBLIC_TINA_CLIENT_ID?.trim();
  if (!clientID || !authorization || authorization.length > 3600 || !/^Bearer [\w.-]+$/.test(authorization)) return false;
  const key = createHash('sha256').update(authorization).digest('hex');
  const now = Date.now();
  if ((verified.get(key) ?? 0) > now) return true;
  verified.delete(key);
  try {
    const user = await isUserAuthorized({ clientID, token: authorization });
    if (!user?.verified || user.enabled === false) return false;
    if (verified.size >= 128) verified.delete(verified.keys().next().value!);
    verified.set(key, now + 15_000);
    return true;
  } catch {
    return false;
  }
}
