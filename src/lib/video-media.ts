import { sectionImagePath } from './section-media';
import { isExternalSiteLink } from './site-links';

export const videoAspectRatios = {
  auto: 'Adapt to video',
  landscape: 'Landscape (16:9)',
  square: 'Square (1:1)',
  portrait: 'Portrait (9:16)',
} as const;

export type SectionVideo = {
  source?: string | null;
  file?: string | null;
  url?: string | null;
  poster?: string | null;
  captions?: string | null;
  title?: string | null;
  autoplay?: boolean | null;
  loop?: boolean | null;
  aspectRatio?: string | null;
  widthDesktop?: number | null;
  widthMobile?: number | null;
  cornerRadius?: number | null;
};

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
    if (video && /^[\w-]{11}$/.test(video)) {
      return { kind: 'embed', provider: 'youtube', id: video, src: 'https://www.youtube-nocookie.com/embed/' + video } as const;
    }
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const video = part === 'video' ? id : part;
    if (video && /^\d+$/.test(video)) {
      const privacyHash = part === 'video' ? url.searchParams.get('h') : id;
      const query = privacyHash && /^[\da-z]+$/i.test(privacyHash) ? '?h=' + privacyHash : '';
      return { kind: 'embed', provider: 'vimeo', id: video, src: 'https://player.vimeo.com/video/' + video + query } as const;
    }
  }
}

export function getSectionVideo(video?: SectionVideo | null) {
  if (video?.source === 'file') {
    const picked = getVideoSource(video.file);
    if (picked?.kind === 'file') return picked;
  }
  const linked = getVideoSource(video?.url);
  return !video?.source || video.source === 'auto' || linked?.kind === video.source ? linked : undefined;
}

type VideoEmbed = Extract<ReturnType<typeof getVideoSource>, { kind: 'embed' }>;

export function getVideoPlaybackUrl(video: VideoEmbed, { loop, muted }: { loop: boolean; muted: boolean }) {
  const url = new URL(video.src);
  url.searchParams.set('autoplay', '1');
  if (muted) url.searchParams.set(video.provider === 'youtube' ? 'mute' : 'muted', '1');
  if (loop) {
    url.searchParams.set('loop', '1');
    if (video.provider === 'youtube') url.searchParams.set('playlist', video.id);
  }
  if (video.provider === 'youtube') url.searchParams.set('playsinline', '1');
  return url.href;
}
