import { siteStyleOptions } from './site-theme';

const paddingChoices = [
  ['none', 'None', '0'],
  ['compact', 'Compact', 'clamp(1rem, 3vw, 2rem)'],
  ['roomy', 'Roomy', 'clamp(3rem, 8vw, 6rem)'],
] as const;

export const sectionLayoutControls = {
  sectionWidth: {
    label: 'Section width',
    property: '--section-width',
    choices: [
      ['narrow', 'Narrow', siteStyleOptions.contentWidth.narrow.css],
      ['wide', 'Wide', siteStyleOptions.contentWidth.wide.css],
      ['full', 'Full width with gutters', '100%'],
    ],
  },
  headingSize: {
    label: 'Heading size',
    property: '--section-heading-size',
    choices: [
      ['small', 'Small', 'clamp(1.5rem, 4vw, 2rem)'],
      ['medium', 'Medium', 'clamp(1.875rem, 5vw, 3rem)'],
      ['large', 'Large', 'clamp(2.25rem, 8vw, 4.5rem)'],
      ['extraLarge', 'Extra large', 'clamp(2.75rem, 10vw, 7rem)'],
    ],
  },
  textSize: {
    label: 'Body text size',
    property: '--section-text-size',
    choices: [
      ['small', 'Small', '0.875rem'],
      ['regular', 'Regular', '1rem'],
      ['large', 'Large', '1.25rem'],
    ],
  },
  buttonTextSize: {
    label: 'Button text size',
    property: '--section-button-text-size',
    choices: [
      ['small', 'Small', '0.875rem'],
      ['large', 'Large', '1.25rem'],
    ],
  },
  topSpacing: { label: 'Top padding', property: '--section-padding-top', choices: paddingChoices },
  bottomSpacing: { label: 'Bottom padding', property: '--section-padding-bottom', choices: paddingChoices },
  contentGap: {
    label: 'Gap between content',
    property: '--section-gap',
    choices: [
      ['compact', 'Compact', '0.5rem'],
      ['regular', 'Regular', '1rem'],
      ['roomy', 'Roomy', '2rem'],
    ],
  },
  mediaWidth: {
    label: 'Image width',
    property: '--section-media-width',
    choices: [
      ['half', 'Half width', '50%'],
      ['threeQuarters', 'Three-quarter width', '75%'],
      ['full', 'Full section width', '100%'],
    ],
  },
} as const;

type ControlName = keyof typeof sectionLayoutControls;
export type SectionLayout = Partial<Record<ControlName, string | null>>;

export function getSectionStyles(layout?: SectionLayout | null) {
  const styles: Record<string, string> = {};
  if (!layout) return styles;

  for (const name of Object.keys(sectionLayoutControls) as ControlName[]) {
    const { property, choices } = sectionLayoutControls[name];
    const choice = choices.find(([value]) => value === layout[name]);
    if (choice) styles[property] = choice[2];
  }

  return styles;
}
