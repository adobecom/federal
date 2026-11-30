// A minimized promo bar stays pinned above the navigation (see
// promo-bar.css); maximized variants still scroll away behind it.
const STICKY_PROMO_SELECTOR
  = '.feds-promo-aside-wrapper > .feds-promo-bar--minimized';

export const hasStickyPromo = (): boolean =>
  document.querySelector(STICKY_PROMO_SELECTOR) !== null;

// Measured live: 0 before the promo is revealed and while a menu hides it.
export const getStickyPromoHeight = (): number =>
  document.querySelector(STICKY_PROMO_SELECTOR)?.parentElement?.offsetHeight
  ?? 0;
