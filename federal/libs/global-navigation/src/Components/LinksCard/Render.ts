import { primaryCTA, secondaryCTA } from "../CTA/Render";
import { link } from "../Link/Render";
import { LinksCard, LinksCardItem } from "./Parse";
import { variantBadge } from "../Badge/Render";
import {
  getAnalyticsAttrs,
  getAriaAttrs,
  getTargetAttrs,
  sanitize,
  icons,
  localizeHref,
} from "../../Utils/Utils";

export const linkscard = ({
  card
}: LinksCard): HTML => renderCard(card);

const renderCard = ({
  title,
  links,
  footerCTA,
  footerLink,
}: LinksCardItem): HTML => {
  const footerLinkClass = footerLink === null
  ? ''
  : ' links-card-footer--has-link';
  const footerLinkMarkup = footerLink === null
  ? ''
  : `<div class="links-card-footer-link">${
    link({ ...footerLink, highlight: true})
  }</div>`;
  const footerCtaAttrs = {
    ariaAttrs: { 'aria-describedby': `links-card-${sanitize(title)}` },
  }
  let footerCtaMarkup = '';
  if (footerCTA?.type === 'PrimaryCTA') {
    footerCtaMarkup = primaryCTA({ ...footerCTA, ...footerCtaAttrs });
  } else if (footerCTA !== null) {
    footerCtaMarkup = secondaryCTA({ ...footerCTA, ...footerCtaAttrs });
  }
  return `
  <article class="links-card" ${getAnalyticsAttrs(title, '')}>
    <div>
      <div class="links-card-title-container" daa-ll="Close">
        <h2 id="links-card-${sanitize(title)}" class="links-card-title" role="heading" aria-level="2">${title}</h2>
        <span class="links-card-chevron" aria-hidden="true">${icons.chevronDown}</span>
      </div>
      <ul class="links-card-links" aria-labelledby="links-card-${sanitize(title)}">
        ${links.map((item) => {
          const variant = item.badge?.variant;
          if (item.badge !== undefined && variant !== undefined
            && item.badge.text !== '') {
            const { href, target } = getTargetAttrs(item.href);
            const description = item.description === undefined
              || item.description === ''
              ? ''
              : `<span class="links-card-links__item-description">${item.description}</span>`;
            const itemClass = description === ''
              ? ''
              : ' class="links-card-links__item--has-description"';
            const titleClass = description === ''
              ? ''
              : ' class="links-card-links__item-title"';
            const analytics = getAnalyticsAttrs(null, item.daaLl ?? item.text);
            const aria = getAriaAttrs(item.ariaAttrs, item.ariaLabel);
            const text = item.mobileText === undefined
              ? item.text
              : `<span class="feds-link__desktop-text">${item.text}</span><span class="feds-link__mobile-text">${item.mobileText}</span>`;
            return `<li${itemClass}>
              <a class="feds-link links-card-links__item-link links-card-links__item-link--badged links-card-links__item-link--${variant}${item.highlight === true ? ' feds-link--highlight' : ''}" href="${localizeHref(href)}"${target !== '' ? ` target="${target}"` : ''}${aria}${analytics}>
                <span class="links-card-links__item-content">
                  <span${titleClass}>${text}</span>
                  ${description}
                </span>
                ${variantBadge(item.badge.text, variant)}
              </a>
            </li>`;
          }
          if (item.description === undefined || item.description === '') {
            return `<li>${link(item)}</li>`;
          }
          const { href, target } = getTargetAttrs(item.href);
          return `<li class="links-card-links__item--has-description">
               <a class="feds-link links-card-links__item-link ${item.highlight ?? false ? 'feds-link--highlight' : ''}" href="${localizeHref(href)}"${target !== '' ? ` target="${target}"` : ''} daa-ll="${item.text}">
                 <span class="links-card-links__item-title">${item.text}</span>
                 <span class="links-card-links__item-description">${item.description}</span>
               </a>
             </li>`;
        }).join("")}
      </ul>
    </div>
    ${footerCTA === null
      ? ""
      : `
    <div class="links-card-footer${footerLinkClass}">
      ${footerLinkMarkup}
      ${footerCtaMarkup}
    </div>`}
  </article>
`.trim();
}

