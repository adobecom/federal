import { isDesktop } from '../Utils/Utils';

// On desktop a minimized promo bar stays pinned above the navigation (see
// promo-bar.css). Below the breakpoint, and for maximized variants, it still
// scrolls away behind it.
const STICKY_PROMO_SELECTOR
  = '.feds-promo-aside-wrapper > .feds-promo-bar--minimized';

export const hasStickyPromo = (): boolean =>
  isDesktop.matches && document.querySelector(STICKY_PROMO_SELECTOR) !== null;

// Measured live: 0 before the promo is revealed and while a menu hides it.
export const getStickyPromoHeight = (): number => (hasStickyPromo()
  ? document.querySelector(STICKY_PROMO_SELECTOR)?.parentElement?.offsetHeight
    ?? 0
  : 0);
