import { PromoCardSmall, PromoCardSmallData } from "./Parse";
import { secondaryCTA } from "../../CTA/Render";
import { sanitize, federateUrl } from "../../../Utils/Utils";

export const promoCardSmall = ({ card }: PromoCardSmall): HTML =>
  renderCard(card);

const renderCard = ({
  title,
  titleHtml,
  body,
  cta,
  ctaHtml,
  ctaTransparent,
  bgImageAlt,
  bgImageSrc,
  bgImageTablet,
  bgImageDesktop,
  bgImageFieldHtml,
}: PromoCardSmallData): HTML => {
  const authoredBg = bgImageFieldHtml !== null
    ? `<div class="promo-card-small__bg">${bgImageFieldHtml}</div>`
    : ""
  return `
  <article class="promo-card-small" daa-lh="promo-card-small">
  ${
    bgImageSrc
      ? renderBgPicture({
        bgImageAlt, bgImageSrc, bgImageTablet, bgImageDesktop,
      })
      : authoredBg
  }
  <div class="promo-card-small__content">
      <div class="promo-card-small__text">
        <h2 id="title-${sanitize(title)}" class="promo-card-small__title" role="heading" aria-level="2">
          ${titleHtml}
        </h2>
        ${body ? `<p class="promo-card-small__body">${body}</p>` : ""}
      </div>
      ${renderCta({ cta, ctaHtml, ctaTransparent, title })}
    </div>
  </article>
`.trim();
}

// Sources only for authored breakpoints, largest first (the browser uses the
// first match), so only one image is downloaded.
const renderBgPicture = ({
  bgImageAlt,
  bgImageSrc,
  bgImageTablet,
  bgImageDesktop,
}: Pick<PromoCardSmallData, "bgImageAlt" | "bgImageSrc" | "bgImageTablet" | "bgImageDesktop">): HTML => `
  <picture class="promo-card__bg">
    ${bgImageDesktop ? `<source media="(min-width: 1024px)" srcset="${federateUrl(bgImageDesktop.src)}">` : ""}
    ${bgImageTablet ? `<source media="(min-width: 768px)" srcset="${federateUrl(bgImageTablet.src)}">` : ""}
    <img
    loading="lazy"
    src="${federateUrl(bgImageSrc)}"
    alt="${bgImageAlt}"
    class="promo-card__bg-image"
  >
  </picture>`;

const renderCta = ({
  cta,
  ctaHtml,
  ctaTransparent,
  title,
}: Pick<PromoCardSmallData, "cta" | "ctaHtml" | "ctaTransparent" | "title">): HTML => {
  const fillClass = ctaTransparent ? " promo-card-small__cta--transparent" : "";
  if (ctaHtml !== null) {
    return `<div class="promo-card-small__cta promo-card-small__cta--merch${fillClass}">${ctaHtml}</div>`;
  }
  if (cta === null) return "";
  return `<div class="promo-card-small__cta${fillClass}">
             ${secondaryCTA({ ...cta, ariaAttrs: { 'aria-describedby': `title-${sanitize(title)}` } })}
           </div>`;
};
