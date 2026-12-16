import { IrrecoverableError, RecoverableError } from "../../../Error/Error";
import { parseSecondaryCTA, SecondaryCTA } from "../../CTA/Parse";
import { isMerchLink, isMasLink, getPromoCtaFillAttrs } from "../../../Utils/Utils";

export type PromoCardSmall = {
  type: "PromoCardSmall";
  card: PromoCardSmallData;
};

// A <source> can't carry alt text, so breakpoint images only need a src.
export type PromoCardSmallBgImage = {
  src: string;
};

export type PromoCardSmallData = {
  title: string;
  titleHtml: string;
  body: string;
  cta: SecondaryCTA | null;
  ctaHtml: string | null;
  ctaTransparent: boolean;
  // Mobile image; also used at every breakpoint without its own image.
  bgImageAlt: string;
  bgImageSrc: string;
  bgImageTablet: PromoCardSmallBgImage | null;
  bgImageDesktop: PromoCardSmallBgImage | null;
  bgImageFieldHtml: string | null;
};

const isCommerceHref = (href: string): boolean =>
  isMerchLink(href) || isMasLink(href);

// An OST/M@S price/field link must survive parse as a live anchor so
// PostRendering/MerchLinks can resolve it in place; textContent dropped it.
const hasCommerceAnchor = (element: Element | null): boolean =>
  element !== null
  && [...element.querySelectorAll('a[href]')].some(
    (anchor) => isCommerceHref(anchor.getAttribute('href') ?? ''),
  );

const ERRORS = {
  MissingContentSection: "Promo card small is missing content section",
  MissingTitleElement: "Promo card small is missing title element",
  MissingTitleText: "Promo card small is missing title text",
  MissingBackgroundImageSection: "Promo card is missing background image section",
  MissingBackgroundImage: "Promo card is missing background image",
  MissingBackgroundImageAlt: "Promo card background image is missing alt text",
  MissingBackgroundImageSrc: "Promo card background image is missing src",
  MissingBackgroundImageTabletSrc: "Promo card background tablet image is missing src",
  MissingBackgroundImageDesktopSrc: "Promo card background desktop image is missing src",
};

export const parsePromoCardSmall = (
  element: Element
): Parsed<PromoCardSmall, RecoverableError> => {
  const errors = new Set<RecoverableError>();

  const requireFields = (inValid: boolean, message: string): void => {
    if (!inValid) return;
    errors.add(new RecoverableError(message));
  };

  const [bgImageSection, contentSection] = element.querySelectorAll(':scope > div');

  if (bgImageSection === undefined)
    throw new IrrecoverableError(ERRORS.MissingBackgroundImageSection);

  // Up to 3 cells give each breakpoint its own image, like the promo bar:
  // 1 cell = all, 2 = mobile+tablet / desktop, 3 = mobile / tablet / desktop.
  const bgImageCells = [...bgImageSection.querySelectorAll(':scope > div')].slice(0, 3);
  const imageCells = bgImageCells.length > 0 ? bgImageCells : [bgImageSection];

  // A cell may contain more than one <picture> (e.g. a decorative one
  // alongside the actual background image); the last is the bg image.
  const pickImage = (cell: Element): HTMLImageElement | null => {
    const pictures = [...cell.querySelectorAll(':scope picture:not(:scope p picture)')];
    return pictures.at(-1)?.querySelector('img') ?? null;
  };

  const [mobileImage = null, secondImage = null, thirdImage = null] =
    imageCells.map(pickImage);
  const tabletImage = imageCells.length === 3 ? secondImage : null;
  const desktopImage = imageCells.length === 3
    ? thirdImage
    : imageCells.length === 2 ? secondImage : null;

  const bgImageElement = mobileImage;
  // M@S background fields are single-image, so only read from one cell.
  const bgImageFieldLink = bgImageElement === null && imageCells.length === 1
    ? [...bgImageSection.querySelectorAll<HTMLAnchorElement>('a[href]')]
      .find((link) =>
        isMasLink(link.href)
        && new URLSearchParams(link.hash.slice(1)).get('field') === 'backgroundImage'
      ) ?? null
    : null;
  const hasFieldLink = bgImageFieldLink === null;
  requireFields(
    bgImageElement === null && hasFieldLink, ERRORS.MissingBackgroundImage,
  );

  const bgImageAlt = bgImageElement?.getAttribute('alt') ?? "";
  requireFields(
    bgImageAlt === "" && hasFieldLink, ERRORS.MissingBackgroundImageAlt,
  );

  const bgImageSrc = bgImageElement?.getAttribute('src') ?? "";
  requireFields(
    bgImageSrc === "" && hasFieldLink, ERRORS.MissingBackgroundImageSrc,
  );

  // Drop a breakpoint image without a src rather than render a broken
  // <source>; that breakpoint falls back to the next smaller image.
  const buildVariant = (
    img: HTMLImageElement | null,
    srcError: string,
  ): PromoCardSmallBgImage | null => {
    if (img === null) return null;
    const src = img.getAttribute('src') ?? "";
    requireFields(src === "", srcError);
    return src === "" ? null : { src };
  };

  const bgImageTablet = buildVariant(
    tabletImage, ERRORS.MissingBackgroundImageTabletSrc,
  );
  const bgImageDesktop = buildVariant(
    desktopImage, ERRORS.MissingBackgroundImageDesktopSrc,
  );

  if (contentSection === undefined)
    throw new IrrecoverableError(ERRORS.MissingContentSection);

  const titleElement = contentSection.querySelector('p:not(:has(strong > a, em > a))') ?? null;
  if (titleElement === null)
    throw new IrrecoverableError(ERRORS.MissingTitleElement);

  const title = titleElement.textContent?.trim() ?? "";
  if (title === "")
    errors.add(new RecoverableError(ERRORS.MissingTitleText));
  // Keep plain text as-is; preserve HTML only for a price/field anchor.
  const titleHtml = hasCommerceAnchor(titleElement)
    ? titleElement.innerHTML.trim()
    : title;

  // body is only used for the presence check + render, so a single field holds
  // HTML for a commerce anchor and plain text otherwise (unlike title, whose
  // plain-text form is still needed for the id/aria seed).
  const bodyElement = contentSection.querySelectorAll('p:not(:has(strong > a, em > a))')[1] ?? null;
  const body = hasCommerceAnchor(bodyElement)
    ? (bodyElement?.innerHTML.trim() ?? "")
    : (bodyElement?.textContent?.trim() ?? "");

  // A M@S/OST CTA is a strong/em-wrapped commerce anchor; the wrapper implies
  // the button style once Milo resolves it. Preserve that wrapper and skip the
  // typed CTA; ordinary (non-commerce) links keep the typed secondary path.
  const ctaAnchor = contentSection.querySelector('strong > a[href], em > a[href]');
  const ctaWrapper = ctaAnchor
    && isCommerceHref(ctaAnchor.getAttribute('href') ?? '')
    ? ctaAnchor.closest('strong, em')
    : null;
  // Strip the suffix from a copy so Milo gets a clean M@S/OST href.
  const ctaWrapperCopy = ctaWrapper?.cloneNode(true) as Element | undefined;
  const merchCtaAnchor = ctaWrapperCopy?.querySelector('a[href]') ?? null;
  const merchFill = getPromoCtaFillAttrs(merchCtaAnchor?.getAttribute('href') ?? '');
  if (merchCtaAnchor !== null && merchFill.transparent)
    merchCtaAnchor.setAttribute('href', merchFill.href);
  const ctaHtml = ctaWrapperCopy?.outerHTML.trim() ?? null;

  const [cta, ctaErrors] = ctaHtml !== null
    ? [null, []] as Parsed<SecondaryCTA | null, RecoverableError>
    : (() : Parsed<SecondaryCTA | null, RecoverableError> => {
      try {
        return parseSecondaryCTA(contentSection) as
          Parsed<SecondaryCTA, RecoverableError>;
      } catch {
        return [null, []];
      }
    })();
  ctaErrors.forEach(e => errors.add(e));
  let ctaTransparent = merchFill.transparent;
  if (cta) {
    const fill = getPromoCtaFillAttrs(cta.href);
    cta.href = fill.href;
    ctaTransparent = fill.transparent;
    cta.daaLl = `${title} - ${cta.daaLl}`;
  }

  return [
    {
      type: "PromoCardSmall",
      card: {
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
        bgImageFieldHtml: bgImageFieldLink?.outerHTML ?? null,
      },
    },
    [...errors],
  ];
};
