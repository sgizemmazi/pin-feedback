import type { ElementInspection, MatchedCssRule } from '@pin/shared';
import { buildAnchor } from './anchor';

const COMPUTED_PROPERTIES = [
  'color',
  'background-color',
  'font-family',
  'font-size',
  'font-weight',
  'line-height',
  'padding',
  'margin',
  'border-radius',
  'border',
  'width',
  'height',
] as const;

/** ::before gibi sözde elementler bu elementin kendisini boyamaz. */
const PSEUDO_ELEMENT_PATTERN = /::?(before|after|first-line|first-letter|placeholder|selection|marker|backdrop)\b/i;

const isGroupingRule = (rule: CSSRule): rule is CSSGroupingRule => 'cssRules' in rule;

const isActiveMediaRule = (rule: CSSRule): boolean =>
  !(rule instanceof CSSMediaRule) || window.matchMedia(rule.media.mediaText).matches;

/** @media, @supports, @layer içindeki kuralları da düzleştirerek toplar. */
const collectStyleRules = (rules: CSSRuleList, collected: CSSStyleRule[]): void => {
  for (const rule of Array.from(rules)) {
    if (rule instanceof CSSStyleRule) {
      collected.push(rule);
    } else if (rule instanceof CSSImportRule) {
      if (rule.styleSheet) collectFromSheet(rule.styleSheet, collected);
    } else if (isGroupingRule(rule) && isActiveMediaRule(rule)) {
      collectStyleRules(rule.cssRules, collected);
    }
  }
};

const collectFromSheet = (sheet: CSSStyleSheet, collected: CSSStyleRule[]): void => {
  collectStyleRules(sheet.cssRules, collected);
};

const safeMatches = (element: Element, selector: string): boolean => {
  if (PSEUDO_ELEMENT_PATTERN.test(selector)) return false;
  try {
    return element.matches(selector);
  } catch {
    return false;
  }
};

const safeCount = (selector: string): number => {
  try {
    return document.querySelectorAll(selector).length;
  } catch {
    return 0;
  }
};

/**
 * cssText'i okuruz, çünkü tarayıcı burada shorthand'leri korur
 * (`background: var(--brand)`); stil üzerinde dolaşmak ise onları
 * onlarca boş longhand'e açar.
 */
const splitDeclarations = (cssText: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let current = '';
  for (const char of cssText) {
    if (quote) {
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '(') {
      depth += 1;
    } else if (char === ')') {
      depth -= 1;
    } else if (char === ';' && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  parts.push(current);
  return parts.map((part) => part.trim()).filter(Boolean);
};

const declarationsOf = (style: CSSStyleDeclaration): Record<string, string> => {
  const declarations: Record<string, string> = {};
  for (const declaration of splitDeclarations(style.cssText)) {
    const separatorIndex = declaration.indexOf(':');
    if (separatorIndex <= 0) continue;
    declarations[declaration.slice(0, separatorIndex).trim()] = declaration.slice(separatorIndex + 1).trim();
  }
  return declarations;
};

const rootSheetHref = (sheet: CSSStyleSheet | null): string | null => {
  let current = sheet;
  while (current) {
    if (current.href) return current.href;
    current = current.parentStyleSheet;
  }
  return null;
};

const toMatchedRule = (rule: CSSStyleRule): MatchedCssRule => ({
  selectorText: rule.selectorText,
  sourceHref: rootSheetHref(rule.parentStyleSheet),
  declarations: declarationsOf(rule.style),
  affectedElementCount: safeCount(rule.selectorText),
});

const unreadableSheet = (sheet: CSSStyleSheet): MatchedCssRule => ({
  selectorText: '',
  sourceHref: sheet.href,
  declarations: {},
  affectedElementCount: 0,
  unreadable: true,
});

/**
 * Elemente uygulanan kuralları belge sırasıyla döner: listede sonra gelen,
 * aynı özgüllükte öncekini ezer. Başka domainden gelen CSS dosyaları CORS
 * nedeniyle okunamaz; onları `unreadable` olarak işaretler.
 */
export const getMatchedRules = (element: Element): MatchedCssRule[] => {
  const matched: MatchedCssRule[] = [];

  for (const sheet of Array.from(document.styleSheets)) {
    const rules: CSSStyleRule[] = [];
    try {
      collectFromSheet(sheet, rules);
    } catch {
      matched.push(unreadableSheet(sheet));
      continue;
    }
    for (const rule of rules) {
      if (safeMatches(element, rule.selectorText)) matched.push(toMatchedRule(rule));
    }
  }
  return matched;
};

const computedOf = (element: Element): Record<string, string> => {
  const style = getComputedStyle(element);
  return Object.fromEntries(COMPUTED_PROPERTIES.map((property) => [property, style.getPropertyValue(property)]));
};

export const inspectElement = (element: HTMLElement): ElementInspection => ({
  anchor: buildAnchor(element),
  inlineStyle: declarationsOf(element.style),
  matchedRules: getMatchedRules(element),
  computed: computedOf(element),
});
