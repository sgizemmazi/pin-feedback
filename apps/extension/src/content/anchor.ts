import type { ElementAnchor } from '@pin/shared';

const MAX_CLASSES_PER_STEP = 2;
const TEXT_SNIPPET_LENGTH = 80;

const isUnique = (selector: string): boolean => document.querySelectorAll(selector).length === 1;

const nthOfTypeSuffix = (element: Element): string => {
  const parent = element.parentElement;
  if (!parent) return '';
  const siblings = Array.from(parent.children).filter((child) => child.tagName === element.tagName);
  if (siblings.length < 2) return '';
  return `:nth-of-type(${siblings.indexOf(element) + 1})`;
};

const describeStep = (element: Element): string => {
  if (element.id) return `#${CSS.escape(element.id)}`;
  const tag = element.tagName.toLowerCase();
  const classes = Array.from(element.classList)
    .slice(0, MAX_CLASSES_PER_STEP)
    .map((name) => `.${CSS.escape(name)}`)
    .join('');
  return `${tag}${classes}${nthOfTypeSuffix(element)}`;
};

/** Elementi tek başına bulan en kısa selector zincirini üretir. */
export const buildSelector = (element: Element): string => {
  const steps: string[] = [];
  let current: Element | null = element;

  while (current && current !== document.documentElement) {
    steps.unshift(describeStep(current));
    const selector = steps.join(' > ');
    if (isUnique(selector)) return selector;
    current = current.parentElement;
  }
  return steps.join(' > ');
};

const textSnippetOf = (element: Element): string | null => {
  const text = element.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  return text ? text.slice(0, TEXT_SNIPPET_LENGTH) : null;
};

const relativePositionOf = (element: Element): ElementAnchor['relativePosition'] => {
  const rect = element.getBoundingClientRect();
  const page = document.documentElement;
  return {
    x: (rect.left + window.scrollX + rect.width / 2) / page.scrollWidth,
    y: (rect.top + window.scrollY + rect.height / 2) / page.scrollHeight,
  };
};

export const buildAnchor = (element: Element): ElementAnchor => ({
  selector: buildSelector(element),
  textSnippet: textSnippetOf(element),
  tagName: element.tagName.toLowerCase(),
  relativePosition: relativePositionOf(element),
});
