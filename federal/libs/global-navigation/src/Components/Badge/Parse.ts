import { parseCommerceCopy } from "../../Utils/Utils";

const badgeVariants = ['promo', 'new-features', 'new-features-dark'] as const;

export type BadgeVariant = typeof badgeVariants[number];

export const isBadgeVariant = (
  value: string | undefined,
): value is BadgeVariant => {
  const variants: readonly string[] = badgeVariants;
  return value !== undefined && variants.includes(value);
};

export type Badge = {
  text: string;
  isFilled: boolean;
  variant?: BadgeVariant;
};

export const getBadgeVariant = (element: Element): BadgeVariant | undefined =>
  badgeVariants.find((variant) => element.classList.contains(variant));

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
