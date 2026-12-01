import { sectionImagePath } from './section-media';
import { isExternalSiteLink } from './site-links';

export function videoCaptionPath(value?: string | null) {
  const path = sectionImagePath(value);
  return path && /\.vtt$/i.test(new URL(path, 'https://example.invalid').pathname) ? path : undefined;
}

export function getVideoSource(value?: string | null) {
  const source = value?.trim();
  if (!source) return undefined;
  const local = sectionImagePath(source);
  if (!local && !isExternalSiteLink(source)) return undefined;
  const url = new URL(source, 'https://example.invalid');
  if (/\.(mp4|webm|ogv)$/i.test(url.pathname)) return { kind: 'file', src: source } as const;
  if (local) return undefined;

  const [part, id] = url.pathname.split('/').filter(Boolean);
  const host = url.hostname.replace(/^www\./, '');
  if (['youtube.com', 'm.youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(host)) {
    const video = host === 'youtu.be' ? part : part === 'watch' ? url.searchParams.get('v')
      : ['embed', 'shorts', 'live'].includes(part) ? id : undefined;
    if (video && /^[\w-]{11}$/.test(video)) return { kind: 'embed', src: 'https://www.youtube-nocookie.com/embed/' + video } as const;
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const video = part === 'video' ? id : part;
    if (video && /^\d+$/.test(video)) {
      const privacyHash = part === 'video' ? url.searchParams.get('h') : id;
      const query = privacyHash && /^[\da-z]+$/i.test(privacyHash) ? '?h=' + privacyHash : '';
      return { kind: 'embed', src: 'https://player.vimeo.com/video/' + video + query } as const;
    }
  }
}
