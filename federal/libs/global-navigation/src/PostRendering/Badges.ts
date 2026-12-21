export const initBadgeWrapping = (container: HTMLElement): (() => void) => {
  const update = (text: Element): void => {
    const height = text.getBoundingClientRect().height;
    if (height === 0) return;
    const lineHeight = Number.parseFloat(getComputedStyle(text).lineHeight);
    text.parentElement?.classList.toggle(
      'feds-badge--wrapped', height > lineHeight + 1
    );
  };
  const observer = new ResizeObserver((entries) => {
    entries.forEach(({ target }) => update(target));
  });
  container.querySelectorAll('.feds-badge > .feds-badge__text')
    .forEach((text) => {
      observer.observe(text);
      update(text);
    });
  return (): void => observer.disconnect();
};
