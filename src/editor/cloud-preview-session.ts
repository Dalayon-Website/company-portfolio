import type { APIRoute } from 'astro';
import { canPreview, previewCookie } from './cloud-preview-auth';

export const prerender = false;
const cookie = { httpOnly: true, secure: true, sameSite: 'strict', path: '/' } as const;
const headers = { 'Cache-Control': 'private, no-store' };

export const POST: APIRoute = async ({ request, url, cookies }) => {
  if (request.headers.get('origin') !== url.origin) return new Response(null, { status: 403, headers });
  const authorization = request.headers.get('authorization') ?? undefined;
  if (!authorization || !await canPreview(authorization)) return new Response(null, { status: 401, headers });
  cookies.set(previewCookie, authorization.slice('Bearer '.length), { ...cookie, maxAge: 3600 });
  return new Response(null, { status: 204, headers });
};

export const DELETE: APIRoute = ({ request, url, cookies }) => {
  if (request.headers.get('origin') !== url.origin) return new Response(null, { status: 403, headers });
  cookies.delete(previewCookie, cookie);
  return new Response(null, { status: 204, headers });
};
