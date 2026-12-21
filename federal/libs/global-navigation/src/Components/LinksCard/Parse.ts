import { IrrecoverableError, RecoverableError } from "../../Error/Error";
import { Link, parseLink } from "../Link/Parse";
import {
  isMerchLink, isMasLink, isMasFieldLink, parseCommerceCopy,
  parseListAndAccumulateErrors,
} from "../../Utils/Utils";
import { parsePrimaryCTA, parseSecondaryCTA, PrimaryCTA, SecondaryCTA } from "../CTA/Parse";
import {
  Badge, BadgeVariant, getBadgeVariant, isBadgeVariant, parseBadges,
} from "../Badge/Parse";

// True for OST/miniplans and M@S studio links (prices/fields).
const isCommerceHref = (href: string): boolean =>
  isMerchLink(href) || isMasLink(href);

export type LinksCard = {
  type: "LinksCard";
  card: LinksCardItem;
};

export type LinksCardItem = {
  type: "LinksCardItem";
  title: string;
  links: Array<Link & { description?: string; badge?: Badge }>;
  footerCTA: PrimaryCTA | SecondaryCTA | null;
  footerLink: Link | null;
};

export const parseLinksCard = (
  element: HTMLElement | Element
): Parsed<LinksCard, RecoverableError> => {
  const [card, errors] = parseCard(element);
  return [
    {
      type: "LinksCard",
      card,
    },
    errors
  ];
};

type MarkedBadge = {
  badge: Badge;
  description: string;
};

const parseCommerceBadgeLabel = (
  element: Element,
  prefixLength: number,
): string | undefined => {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let remaining = prefixLength;
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    // The marker itself must be outside any commerce link.
    const parentLink = node.parentElement?.closest('a') ?? null;
    const text = node.textContent ?? '';
    if (parentLink !== null && text.slice(0, remaining).trim() !== '')
      return undefined;
    const length = text.length;
    if (remaining <= length) {
      const label = document.createRange();
      label.selectNodeContents(element);
      label.setStart(node, remaining);
      const copy = document.createElement('span');
      copy.append(label.cloneContents());
      if (copy.querySelector('a') === null) return undefined;
      return parseCommerceCopy(copy).trim();
    }
    remaining -= length;
  }
  return undefined;
};

const parseMarkedBadge = (
  element: Element | null,
  defaultVariant?: BadgeVariant,
): Parsed<MarkedBadge | undefined, RecoverableError> => {
  if (element?.tagName !== 'P') return [undefined, []];
  const anchors = [...element.querySelectorAll('a')];
  if (anchors.length > 0 && (element.querySelector('br') !== null
    || anchors.some((anchor) => {
      const href = anchor.getAttribute('href') ?? '';
      return !isMerchLink(href) && !isMasFieldLink(href);
    }))) return [undefined, []];

  const breaks = [...element.querySelectorAll('br')];
  for (let index = breaks.length; index >= 0; index--) {
    const line = document.createRange();
    line.selectNodeContents(element);
    if (index > 0) line.setStartAfter(breaks[index - 1]);
    if (index < breaks.length) line.setEndBefore(breaks[index]);
    const rawText = line.toString();
    const text = rawText.trim();
    if (text === '') continue;
    const marker = /^(Badge(?:\s*\(([^)]*)\))?\s*:\s*)([\s\S]*)$/i.exec(text);
    if (marker === null) return [undefined, []];
    let commerceLabel: string | undefined;
    if (anchors.length > 0) {
      const prefixLength = rawText.indexOf(text) + marker[1].length;
      commerceLabel = parseCommerceBadgeLabel(element, prefixLength);
      if (commerceLabel === undefined) return [undefined, []];
    }
    const variant = marker[2]?.trim().toLowerCase() ?? defaultVariant;
    // A plain "Badge:" line is metadata only in an opted-in block.
    if (variant === undefined) return [undefined, []];
    if (!isBadgeVariant(variant)) {
      return [undefined, [new RecoverableError(
        `Unsupported Links Card badge variant: ${variant}`
      )]];
    }
    const label = marker[3].trim();
    if (label === '') {
      return [undefined, [new RecoverableError(
        'Links Card badge label must not be empty'
      )]];
    }
    const labelElement = document.createElement('span');
    labelElement.textContent = label;
    const description = document.createRange();
    description.selectNodeContents(element);
    if (index > 0) description.setEndBefore(breaks[index - 1]);
    else description.collapse(true);
    return [{
      badge: {
        text: commerceLabel ?? labelElement.innerHTML, isFilled: false, variant,
      },
      description: description.toString().trim(),
    }, []];
  }
  return [undefined, []];
};

const parseCard = (
  element: Element
): Parsed<LinksCardItem, RecoverableError> => {
  const titleElement = element.querySelector('h2, h3, h4') || null;
  const defaultVariant = getBadgeVariant(element);
  const badgeCells = defaultVariant !== undefined
    ? [...element.querySelectorAll(':scope > div > div:nth-child(2)')]
    : [];
  const badgeAnchors = new Set<Element>(
    badgeCells.flatMap((cell) => [...cell.querySelectorAll('a')])
  );
  const badgeErrors: RecoverableError[] = [];
  const commerceBadges = new Map<Element, MarkedBadge | undefined>();
  element.querySelectorAll('p').forEach((paragraph) => {
    const anchors = [...paragraph.querySelectorAll('a')];
    if (anchors.length === 0
      || anchors.some((anchor) => badgeAnchors.has(anchor))) return;
    const [marked, errors] = parseMarkedBadge(paragraph, defaultVariant);
    if (marked === undefined && errors.length === 0) return;
    commerceBadges.set(paragraph, marked);
    anchors.forEach((anchor) => badgeAnchors.add(anchor));
    badgeErrors.push(...errors);
  });
  const usedCommerceBadges = new Set<Element>();
  const parseEntryBadge = (
    paragraph: Element,
  ): Parsed<MarkedBadge | undefined, RecoverableError> => {
    if (!commerceBadges.has(paragraph))
      return parseMarkedBadge(paragraph, defaultVariant);
    usedCommerceBadges.add(paragraph);
    return [commerceBadges.get(paragraph), []];
  };
  const footerCtaAnchor = [...element.querySelectorAll('em > a')]
    .find((anchor) => !badgeAnchors.has(anchor))
    ?? [...element.querySelectorAll(':not(h6) > strong > a')]
      .find((anchor) => !badgeAnchors.has(anchor))
    ?? null;
  const footerCtaParentP = footerCtaAnchor?.closest('p') ?? null;
  const footerLinkAnchor = footerCtaParentP
    ? [...footerCtaParentP.querySelectorAll('a')]
      .find((anchor) => anchor !== footerCtaAnchor) ?? null
    : null;
  const badges = new Map<Element, Badge>();
  badgeCells.forEach((cell) => {
    if ((cell.textContent ?? '').trim() === '') return;
    const authoredVariant = cell.nextElementSibling?.textContent?.trim() ?? '';
    const variant = authoredVariant === '' ? defaultVariant : authoredVariant;
    if (!isBadgeVariant(variant)) {
      badgeErrors.push(new RecoverableError(
        `Unsupported Links Card badge variant: ${authoredVariant}`
      ));
      return;
    }
    const badge = parseBadges(cell, variant)[0];
    const content = cell.previousElementSibling;
    if (badge === undefined || content === null) return;
    const products = [...content.querySelectorAll('a')].filter(
      (anchor) => anchor !== footerCtaAnchor
        && anchor !== footerLinkAnchor
        && !isCommerceHref(anchor.getAttribute('href') ?? '')
    );
    if (products.length !== 1) {
      badgeErrors.push(new RecoverableError(
        'Expected one product link per badged Links Card row'
      ));
      return;
    }
    badges.set(products[0], badge);
  });
  // A commerce link in the <p> right after another link is that link's price/
  // field description, not a standalone link — keep it out of the link list.
  const commerceDescriptionAnchors = new Set<Element>();
  [...element.querySelectorAll('a')].forEach((anchor) => {
    if (badgeAnchors.has(anchor)) return;
    if (!isCommerceHref(anchor.getAttribute('href') ?? '')) return;
    const prev = anchor.closest('p')?.previousElementSibling ?? null;
    const prevAnchor = prev?.tagName === 'P' ? prev.querySelector('a') : null;
    if (prevAnchor && !isCommerceHref(prevAnchor.getAttribute('href') ?? '')) {
      commerceDescriptionAnchors.add(anchor);
    }
  });

  const linkElements = [...element.querySelectorAll('a')]
    .filter((anchor) =>
      anchor !== footerCtaAnchor
      && anchor !== footerLinkAnchor
      && !badgeAnchors.has(anchor)
      && !commerceDescriptionAnchors.has(anchor));
  if (linkElements.length === 0) {
    throw new IrrecoverableError("Expected at least one link");
  }
  const markedDescriptions = new Map<Element, string>();
  linkElements.forEach((anchor) => {
    const paragraph = anchor.closest('p');
    const description = paragraph?.nextElementSibling ?? null;
    if (description?.tagName !== 'P') return;
    const hasProductLink = [...description.querySelectorAll('a')]
      .some((link) => !commerceDescriptionAnchors.has(link)
        && !badgeAnchors.has(link));
    if (hasProductLink) return;
    const [inline, inlineErrors] = parseEntryBadge(description);
    badgeErrors.push(...inlineErrors);
    const marked = inline === undefined ? [] : [inline];
    let next = description.nextElementSibling;
    while (next?.tagName === 'P') {
      const [following, followingErrors] = parseEntryBadge(next);
      badgeErrors.push(...followingErrors);
      if (following === undefined || following.description !== '') break;
      marked.push(following);
      next = next.nextElementSibling;
    }
    if (marked.length === 0) return;
    const productCount = [...(paragraph?.querySelectorAll('a') ?? [])]
      .filter((link) => linkElements.includes(link)).length;
    if (productCount !== 1) {
      badgeErrors.push(new RecoverableError(
        'Expected one product link per marked Links Card entry'
      ));
      return;
    }
    if (inline !== undefined)
      markedDescriptions.set(anchor, inline.description);
    const duplicate = badges.has(anchor) || marked.length > 1;
    if (duplicate) {
      badges.delete(anchor);
      badgeErrors.push(new RecoverableError(
        'Expected only one badge per Links Card product'
      ));
      return;
    }
    badges.set(anchor, marked[0].badge);
  });
  commerceBadges.forEach((marked, paragraph) => {
    if (marked !== undefined && !usedCommerceBadges.has(paragraph)) {
      badgeErrors.push(new RecoverableError(
        'Expected commerce badge immediately after its product or description'
      ));
    }
  });
  const [links, linkErrors] = parseListAndAccumulateErrors(
    linkElements,
    (anchor) => {
      const [parsedLink, errors] = parseLink(anchor);
      const link: Link & { description?: string; badge?: Badge }
        = parsedLink;
      const badge = badges.get(anchor);
      if (badge !== undefined) link.badge = badge;
      link.highlight = anchor.parentElement?.tagName === 'STRONG'
        && anchor.parentElement?.parentElement?.tagName === 'H6';
      const anchorParentP = anchor.closest('p');
      const nextSibling = anchorParentP?.nextElementSibling;
      if (nextSibling?.tagName === 'P') {
        const descAnchors = [...nextSibling.querySelectorAll('a')]
          .filter((descAnchor) => commerceDescriptionAnchors.has(descAnchor));
        if (nextSibling.querySelector('a') === null) {
          link.description = nextSibling.textContent?.trim() ?? undefined;
        } else if (descAnchors.length > 0) {
          // Swap every commerce anchor for a non-anchor placeholder so none
          // stays a nested <a> in the card link; MerchLinks resolves each.
          descAnchors.forEach((descAnchor) => {
            const href = descAnchor.getAttribute('href') ?? '';
            const placeholder = document.createElement('span');
            placeholder.className = 'feds-commerce-placeholder';
            placeholder.dataset.commerceHref = href;
            placeholder.replaceChildren(...descAnchor.childNodes);
            descAnchor.replaceWith(placeholder);
          });
          link.description = nextSibling.innerHTML.trim();
        }
      }
      const markedDescription = markedDescriptions.get(anchor);
      if (markedDescription !== undefined)
        link.description = markedDescription === '' ? undefined
          : markedDescription;
      return [link, errors];
    }
  );

  const isPrimary = footerCtaAnchor?.parentElement?.tagName === 'STRONG';
  const [footerCTA, ctaErrors]
    = (() : Parsed<PrimaryCTA | SecondaryCTA | null, RecoverableError> => {
      try {
        return isPrimary
          ? parsePrimaryCTA(footerCtaParentP) as Parsed<
              PrimaryCTA,
              RecoverableError
            >
          : parseSecondaryCTA(footerCtaParentP) as Parsed<
              SecondaryCTA, RecoverableError
            >;
      } catch {
        return [null, []];
      }
    })();
  if (footerCTA) {
    footerCTA.daaLl = `${titleElement?.textContent ?? ''} - ${footerCTA?.daaLl}`;
  }
  const [footerLink, footerLinkErrors]: Parsed<Link | null, RecoverableError>
    = footerLinkAnchor ? parseLink(footerLinkAnchor) : [null, []];
  return [
    {
      type: "LinksCardItem",
      title: titleElement?.textContent ?? "",
      links,
      footerCTA,
      footerLink,
    },
    [...linkErrors, ...ctaErrors, ...footerLinkErrors, ...badgeErrors]
  ];
};

