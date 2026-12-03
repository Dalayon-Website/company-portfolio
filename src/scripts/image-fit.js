function fitImage(image) {
  if (!(image instanceof HTMLImageElement) || !image.hasAttribute('data-fit-image')) return;
  const section = image.closest('[data-image-fit]');
  if (!(section instanceof HTMLElement)) return;
  const ratio = image.naturalWidth / image.naturalHeight;
  if (Number.isFinite(ratio) && ratio > 0) {
    section.style.setProperty('--loaded-image-ratio', String(ratio));
    section.setAttribute('data-image-fit-ready', '');
  } else {
    section.style.removeProperty('--loaded-image-ratio');
    section.removeAttribute('data-image-fit-ready');
  }
}

// Capture image loads from newly rendered Tina islands and responsive picture sources.
document.addEventListener('load', (event) => fitImage(event.target), true);
document.addEventListener('error', (event) => fitImage(event.target), true);
document.querySelectorAll('[data-fit-image]').forEach(fitImage);

export {};
