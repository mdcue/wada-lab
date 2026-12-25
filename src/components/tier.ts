export const tierLabel = (tier: string) =>
  tier === 'AAA' ? 'Great for text'
  : tier === 'AA' ? 'Good for text'
  : tier === 'large' ? 'Large text only'
  : 'Not for text';

/** Tier is shown by fill and outline style as well as text, so colour is never the only signal. */
export const tierClass = (tier: string) =>
  tier === 'AAA' || tier === 'AA'
    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
    : tier === 'large'
      ? 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-on-surface dark:border-dark-outline'
      : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-dashed border-light-outline dark:border-dark-outline-variant';
