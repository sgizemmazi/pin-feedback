import type { AiAnalyst, AnalystDecision, AnalystInput } from './analyst.types.js';

/**
 * API anahtarı yokken kullanılan taklit AI.
 * Basit kelime kurallarıyla çalışır: renk, boyut ve köşe isteklerini anlar.
 * Gerçek Claude'un yerini tutmaz ama bütün akışı anahtarsız denemeye yeter.
 */
const COLORS: Record<string, string> = {
  kırmızı: '#dc2626',
  red: '#dc2626',
  mavi: '#2563eb',
  blue: '#2563eb',
  yeşil: '#16a34a',
  green: '#16a34a',
  siyah: '#111827',
  black: '#111827',
  beyaz: '#ffffff',
  white: '#ffffff',
  sarı: '#eab308',
  yellow: '#eab308',
  turuncu: '#ea580c',
  orange: '#ea580c',
  mor: '#7c3aed',
  purple: '#7c3aed',
  gri: '#6b7280',
  gray: '#6b7280',
  pembe: '#db2777',
  pink: '#db2777',
};

const TEXT_WORDS = /yazı|metin|text|font|başlık/;
const BIGGER = /büyü|büyük|bigger|larger/;
const SMALLER = /küçül|küçük|smaller/;
const ROUNDED = /köşe|yuvarlak|round/;

/** Yazı değiştirme niyeti: "yazısı ... olsun", "metni ...", "... yazsın" */
const TEXT_INTENT = /yazı|yazan|metin|metni|text|label|yazsın|adı|ismi/i;
const QUOTED = /[“"'‘«]([^”"'’»]{1,120})[”"'’»]/;
const TEXT_PATTERN = /(?:yazı(?:sı)?|metni?|text|label|adı|ismi)\s*(?:da|de)?\s*[:=]?\s+(.+?)\s+(?:olsun|yazsın|yapalım|yap)\b/i;
const WRITES_PATTERN = /(.+?)\s+yazsın\b/i;

const lastClientRaw = (input: AnalystInput) =>
  [...input.conversation].reverse().find((message) => message.from === 'client')?.text ?? '';

const lastClientMessage = (input: AnalystInput) => lastClientRaw(input).toLocaleLowerCase('tr');

const isStyleWord = (candidate: string) => {
  const lower = candidate.toLocaleLowerCase('tr');
  return Object.keys(COLORS).some((word) => lower.includes(word)) || BIGGER.test(lower) || SMALLER.test(lower) || ROUNDED.test(lower);
};

/** Müşteri yazının değişmesini mi istiyor? İstiyorsa yeni yazı ne? */
const findNewText = (raw: string): string | null => {
  if (!TEXT_INTENT.test(raw)) return null;
  // Tırnak içindeki yazı her zaman yeni yazıdır: "Kırmızı kampanya" bir renk isteği değildir.
  const quoted = raw.match(QUOTED)?.[1]?.trim();
  if (quoted) return quoted;
  const candidate = raw.match(TEXT_PATTERN)?.[1] ?? raw.match(WRITES_PATTERN)?.[1];
  const clean = candidate?.replace(/[.!?,;:]+$/, '').trim();
  // Tırnaksız "yazısı kırmızı olsun" bir yazı değil, renk isteğidir.
  return clean && !isStyleWord(clean) ? clean : null;
};

const computedFontSize = (input: AnalystInput): number => {
  const computed = (input.context as { computed?: Record<string, string> } | null)?.computed;
  return Number.parseFloat(computed?.['font-size'] ?? '') || 16;
};

const findColor = (text: string): [string, string] | undefined =>
  Object.entries(COLORS).find(([word]) => text.includes(word));

const guessChanges = (input: AnalystInput, text: string): Record<string, string> => {
  const color = findColor(text);
  if (color) {
    const property = TEXT_WORDS.test(text) ? 'color' : 'background-color';
    return { [property]: color[1] };
  }
  if (BIGGER.test(text)) return { 'font-size': `${Math.round(computedFontSize(input) * 1.25)}px` };
  if (SMALLER.test(text)) return { 'font-size': `${Math.round(computedFontSize(input) * 0.85)}px` };
  if (ROUNDED.test(text)) return { 'border-radius': '12px' };
  return {};
};

const summarize = (changes: Record<string, string>, newText: string | null): string => {
  const parts = Object.entries(changes).map(([property, value]) => `${property}: ${value}`);
  if (newText) parts.unshift(`yazı: “${newText}”`);
  return parts.join(', ');
};

export class FakeAnalyst implements AiAnalyst {
  readonly name = 'fake';

  async analyze(input: AnalystInput): Promise<AnalystDecision> {
    const raw = lastClientRaw(input);
    const text = lastClientMessage(input);
    const newText = findNewText(raw);

    if (newText && !input.element.textEditable) {
      return {
        type: 'task',
        taskTitle: `Yazıyı “${newText}” olarak değiştir`,
        reply: 'Bu elementin içinde başka parçalar da var, yazısını güvenle değiştiremiyorum. Ekibe ilettim.',
      };
    }

    // Yeni yazının içindeki kelimeler (örn. "Kırmızı kampanya") renk isteği sanılmasın.
    const styleSource = newText ? text.replace(newText.toLocaleLowerCase('tr'), '') : text;
    const changes = guessChanges(input, styleSource);
    if (newText || Object.keys(changes).length) {
      return {
        type: 'ui_change',
        targetSelector: input.element.selector,
        changes,
        newText,
        reply: `Önizlemeyi ekranında uyguladım (${summarize(changes, newText)}). Olmuş mu?`,
      };
    }

    const alreadyAsked = input.conversation.some((message) => message.from === 'ai');
    if (alreadyAsked) {
      return {
        type: 'task',
        taskTitle: input.conversation[0]?.text.slice(0, 120) ?? 'Müşteri isteği',
        reply: 'Bu isteği kendim yapamıyorum. Ekibe ilettim, bir developer inceleyecek.',
      };
    }
    return {
      type: 'question',
      reply: 'Tam olarak neyi değiştirmemi istersin? Örneğin rengi, yazı boyutunu ya da butonun yazısını.',
    };
  }
}
