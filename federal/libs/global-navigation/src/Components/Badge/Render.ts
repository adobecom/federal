import { BadgeVariant } from "./Parse";

export const variantBadge = (
  text: string,
  variant: BadgeVariant,
  classes = '',
): HTML =>
  `<span class="feds-badge feds-${variant}-badge${classes === '' ? '' : ` ${classes}`}">${text}</span>`;
