export const marqueeDefaultWidth = 'edge';

export const marqueeIcons = {
  sparkle: { label: 'Sparkle', symbol: '✦' },
  star: { label: 'Star', symbol: '★' },
  diamond: { label: 'Diamond', symbol: '◆' },
  arrow: { label: 'Arrow', symbol: '→' },
  check: { label: 'Check', symbol: '✓' },
  heart: { label: 'Heart', symbol: '♥' },
} as const;

export function getMarqueeIcon(value?: string | null) {
  return value && Object.hasOwn(marqueeIcons, value) ? marqueeIcons[value as keyof typeof marqueeIcons] : undefined;
}
