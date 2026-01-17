const placeholderPatterns: RegExp[] = [
  /^N\/A$/i,
  /^NaN$/i,
  /^\$?0(\.0+)?$/,
  /^\$0\.00$/,
  /^0\.00$/,
  /^0\.00\s*ZEC$/i,
  /^0\s*ZEC$/i,
  /^0\.0+%$/,
  /^-?0\.0+%$/,
  /^0(\.0+)?\/100$/,
];

const valueSelector = [
  '[data-testid$="-value"]',
  '[data-testid$="-subtitle"]',
  '[data-testid$="-score"]',
  '[data-testid$="-percentage"]',
].join(', ');

export const expectNoPlaceholderValues = (container: HTMLElement) => {
  const elements = container.querySelectorAll<HTMLElement>(valueSelector);

  elements.forEach((element) => {
    const text = (element.textContent || '').trim();
    if (!text) {
      return;
    }
    placeholderPatterns.forEach((pattern) => {
      expect(text).not.toMatch(pattern);
    });
  });
};
