import { BadgeVariant } from "./Parse";
import { setSanitizedHTML } from "../../Utils/Utils";

const isCommerceOnly = (text: string): boolean => {
  const content = document.createElement('span');
  setSanitizedHTML(content, text);
  const fields = content.querySelectorAll('.feds-commerce-placeholder');
  if (fields.length === 0) return false;
  fields.forEach((field) => field.remove());
  return (content.textContent ?? '').trim() === '';
};

export const variantBadge = (
  text: string,
  variant: BadgeVariant,
  classes = '',
): HTML => {
  const pending = isCommerceOnly(text) ? ' data-feds-badge-pending' : '';
  return `<span class="feds-badge feds-${variant}-badge${classes === '' ? '' : ` ${classes}`}"${pending}><span class="feds-badge__text">${text}</span></span>`;
};
