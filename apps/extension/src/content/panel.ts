import type { ElementInspection, MatchedCssRule } from '@pin/shared';
import { h } from './dom';

const COLOR_PROPERTIES = new Set(['color', 'background-color']);

const fileNameOf = (href: string | null): string => {
  if (!href) return '<style> etiketi';
  try {
    const { pathname } = new URL(href);
    return pathname.split('/').filter(Boolean).pop() ?? href;
  } catch {
    return href;
  }
};

const renderDeclarations = (declarations: Record<string, string>): HTMLElement[] =>
  Object.entries(declarations).map(([property, value]) =>
    h('div', { class: 'decl mono' }, h('span', { class: 'decl-prop' }, `${property}:`), h('span', {}, value)),
  );

const renderAffectedBadge = (count: number): HTMLElement => {
  const isShared = count > 1;
  return h('span', { class: isShared ? 'badge warn' : 'badge' }, isShared ? `${count} element` : 'sadece bu');
};

const renderRule = (rule: MatchedCssRule): HTMLElement => {
  if (rule.unreadable) {
    return h(
      'div',
      { class: 'rule' },
      h('div', { class: 'rule-source', title: rule.sourceHref ?? '' }, fileNameOf(rule.sourceHref)),
      h('div', { class: 'muted' }, 'Başka domainden geliyor, tarayıcı içeriğini okumaya izin vermiyor (CORS).'),
    );
  }
  return h(
    'div',
    { class: 'rule' },
    h(
      'div',
      { class: 'rule-head' },
      h('code', { class: 'rule-selector' }, rule.selectorText),
      renderAffectedBadge(rule.affectedElementCount),
    ),
    h('div', { class: 'rule-source', title: rule.sourceHref ?? '' }, fileNameOf(rule.sourceHref)),
    ...renderDeclarations(rule.declarations),
  );
};

const renderRules = (rules: MatchedCssRule[]): HTMLElement => {
  const body = rules.length
    ? [...rules].reverse().map(renderRule)
    : [h('div', { class: 'muted' }, 'Bu elemente doğrudan uygulanan bir kural yok; stiller üst elementlerden miras geliyor.')];
  return h(
    'section',
    {},
    h('h3', {}, 'Uygulanan kurallar'),
    h('div', { class: 'muted', style: 'margin-bottom:8px;font-size:12px' }, 'Üstteki alttakini ezer.'),
    ...body,
  );
};

const renderInline = (inlineStyle: Record<string, string>): HTMLElement | null => {
  if (!Object.keys(inlineStyle).length) return null;
  return h('section', {}, h('h3', {}, 'Inline style'), h('div', { class: 'rule' }, ...renderDeclarations(inlineStyle)));
};

const renderComputedRow = ([property, value]: [string, string]): HTMLElement =>
  h(
    'div',
    { class: 'computed-row mono' },
    h('span', { class: 'decl-prop' }, property),
    h(
      'span',
      {},
      COLOR_PROPERTIES.has(property) ? h('span', { class: 'swatch', style: `background:${value}` }) : null,
      value,
    ),
  );

const renderComputed = (computed: Record<string, string>): HTMLElement =>
  h('section', {}, h('h3', {}, 'Sonuç değerler'), ...Object.entries(computed).map(renderComputedRow));

export type PreviewHandlers = {
  onPreview: (input: string) => string | null;
  onRevert: () => void;
};

const renderPreview = ({ onPreview, onRevert }: PreviewHandlers): HTMLElement => {
  const input = h('textarea', { placeholder: 'background-color: #e11d48;\nborder-radius: 12px' });
  const error = h('div', { class: 'error' });
  const previewButton = h('button', { class: 'primary', type: 'button' }, 'Önizle');
  const revertButton = h('button', { type: 'button' }, 'Geri al');

  previewButton.addEventListener('click', () => {
    error.textContent = onPreview(input.value) ?? '';
  });
  revertButton.addEventListener('click', () => {
    onRevert();
    error.textContent = '';
  });
  input.addEventListener('keydown', (event) => event.stopPropagation());

  return h(
    'section',
    {},
    h('h3', {}, 'Nasıl durur?'),
    h('div', { class: 'muted', style: 'margin-bottom:8px;font-size:12px' }, 'Değişiklik sadece senin ekranında uygulanır.'),
    input,
    h('div', { class: 'actions' }, previewButton, revertButton),
    error,
  );
};

export const renderInspection = (inspection: ElementInspection, handlers: PreviewHandlers): HTMLElement[] =>
  [
    h('section', {}, h('h3', {}, 'Selector'), h('code', { class: 'selector' }, inspection.anchor.selector)),
    renderPreview(handlers),
    renderRules(inspection.matchedRules),
    renderInline(inspection.inlineStyle),
    renderComputed(inspection.computed),
  ].filter((node): node is HTMLElement => node !== null);
