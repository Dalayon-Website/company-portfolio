export class SiteVideoPlayer extends HTMLElement {
  connectedCallback() {
    this.listeners = new AbortController();
    const trigger = this.querySelector('[data-video-play]');
    trigger?.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (this.loadEmbed(false)) event.preventDefault();
    }, { signal: this.listeners.signal });

    if (!this.hasAttribute('data-video-autoplay') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const video = this.querySelector('video');
    if (video) {
      video.muted = true;
      void video.play().catch(() => {});
    } else {
      this.loadEmbed(true);
    }
  }

  disconnectedCallback() {
    this.listeners?.abort();
    this.querySelector('video')?.pause();
  }

  loadEmbed(autoplay) {
    const trigger = this.querySelector('[data-video-play]');
    const template = this.querySelector('template');
    const player = template?.content.querySelector('iframe')?.cloneNode();
    const src = autoplay ? player?.dataset.autoplayUrl : player?.dataset.playbackUrl;
    if (!trigger || !player || !src) return false;
    player.src = src;
    trigger.replaceWith(player);
    template.remove();
    if (!autoplay) player.focus();
    return true;
  }
}

if (!customElements.get('site-video-player')) customElements.define('site-video-player', SiteVideoPlayer);
