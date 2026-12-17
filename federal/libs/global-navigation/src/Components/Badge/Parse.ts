import { parseCommerceCopy } from "../../Utils/Utils";

export type BadgeVariant = 'promo' | 'new-features';

export type Badge = {
  text: string;
  isFilled: boolean;
  variant?: BadgeVariant;
};

export const getBadgeVariant = (element: Element): BadgeVariant | undefined => {
  if (element.classList.contains('promo')) return 'promo';
  if (element.classList.contains('new-features')) return 'new-features';
  return undefined;
};

export const parseBadges = (
  cell: Element | null,
  variant?: BadgeVariant,
): Badge[] => {
  if (cell === null) return [];
  const paragraphs = cell.querySelectorAll('p');
  const content = paragraphs.length > 0 ? Array.from(paragraphs) : [cell];
  const nonEmpty = content.filter(
    (element) => (element.textContent ?? '').trim() !== ''
  );
  const selected = variant === undefined ? nonEmpty : nonEmpty.slice(0, 1);
  return selected.map((element) => ({
    text: parseCommerceCopy(element).trim(),
    isFilled: element.querySelector('strong') !== null,
    ...(variant === undefined ? {} : { variant }),
  }));
};
