import type { ApiMessage, ApiPin, ApiProposal, ElementInspection, MatchedCssRule } from '@pin/shared';
import { STATUS_LABELS } from './pins';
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

// ---------- Yorum yazma ve konuşma ----------

/** Gönder butonu; işlem sürerken kilitlenir, hata olursa mesajı gösterir. */
const renderSendForm = (placeholder: string, submitLabel: string, onSubmit: (text: string) => Promise<string | null>) => {
  const input = h('textarea', { placeholder, 'aria-label': placeholder });
  const button = h('button', { class: 'primary', type: 'submit' }, submitLabel);
  const error = h('div', { class: 'error' });
  const form = h('form', { class: 'send-form' }, input, h('div', { class: 'actions' }, button), error);

  input.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) form.requestSubmit();
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    button.disabled = true;
    error.textContent = (await onSubmit(text)) ?? '';
    button.disabled = false;
    if (!error.textContent) input.value = '';
  });
  queueMicrotask(() => input.focus());
  return form;
};

export const renderComposer = (onSubmit: (text: string) => Promise<string | null>): HTMLElement =>
  h(
    'section',
    {},
    h('h3', {}, 'Yorumun'),
    renderSendForm('Örn: Bu butonun rengi kırmızı olsun.', 'Gönder', onSubmit),
  );

const formatTime = (iso: string): string =>
  new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const renderMessage = (message: ApiMessage): HTMLElement => {
  const author = message.authorType === 'AI' ? 'Patchwork AI' : (message.author?.name ?? 'Bilinmeyen');
  return h(
    'div',
    { class: message.authorType === 'AI' ? 'message is-ai' : 'message' },
    h('div', { class: 'message-head' }, h('strong', {}, author), h('span', { class: 'muted' }, formatTime(message.createdAt))),
    h('p', {}, message.body),
  );
};

/** Müşterinin henüz cevaplamadığı son AI önerisi (varsa). */
export const pendingProposalOf = (pin: ApiPin): ApiProposal | null => {
  const latest = pin.proposals.at(-1);
  return pin.status === 'PREVIEW_READY' && latest?.decision === 'PENDING' ? latest : null;
};

export type ThreadHandlers = {
  onReply: (text: string) => Promise<string | null>;
  onDecide: (proposal: ApiProposal, decision: 'APPROVED' | 'REJECTED') => Promise<string | null>;
};

const renderProposal = (pin: ApiPin, proposal: ApiProposal, onDecide: ThreadHandlers['onDecide']): HTMLElement => {
  const error = h('div', { class: 'error' });
  const approve = h('button', { type: 'button', class: 'approve' }, 'Olmuş');
  const reject = h('button', { type: 'button' }, 'Olmamış');
  const decide = async (decision: 'APPROVED' | 'REJECTED') => {
    approve.disabled = true;
    reject.disabled = true;
    error.textContent = (await onDecide(proposal, decision)) ?? '';
    approve.disabled = false;
    reject.disabled = false;
  };
  approve.addEventListener('click', () => void decide('APPROVED'));
  reject.addEventListener('click', () => void decide('REJECTED'));

  const appliesToMany = proposal.targetSelector !== pin.selector;
  return h(
    'div',
    { class: 'proposal' },
    h('div', { class: 'proposal-title' }, 'Önizleme şu an ekranında'),
    h('div', { class: 'proposal-changes' }, ...renderDeclarations(proposal.cssChanges)),
    appliesToMany
      ? h('div', { class: 'muted', style: 'margin-bottom:10px;font-size:12px' }, `Aynı türdeki bütün elementlere uygulanır: ${proposal.targetSelector}`)
      : null,
    h('div', { class: 'actions' }, approve, reject),
    error,
  );
};

export const renderThread = (pin: ApiPin, handlers: ThreadHandlers): HTMLElement[] => {
  const proposal = pendingProposalOf(pin);
  const isThinking = pin.status === 'AI_WORKING';
  return [
    h(
      'section',
      {},
      h('div', { class: 'status-row' }, h('span', { class: 'status', 'data-status': pin.status }, STATUS_LABELS[pin.status])),
      h('div', { class: 'messages' }, ...pin.messages.map(renderMessage)),
      isThinking ? h('div', { class: 'thinking' }, h('span', { class: 'thinking-dot' }), 'Patchwork AI düşünüyor…') : null,
      proposal ? renderProposal(pin, proposal, handlers.onDecide) : null,
    ),
    isThinking ? null : h('section', {}, renderSendForm('Cevap yaz…', 'Gönder', handlers.onReply)),
  ].filter((node): node is HTMLElement => node !== null);
};
