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

const lastClientMessage = (input: AnalystInput) =>
  [...input.conversation].reverse().find((message) => message.from === 'client')?.text.toLocaleLowerCase('tr') ?? '';

const computedFontSize = (input: AnalystInput): number => {
  const computed = (input.context as { computed?: Record<string, string> } | null)?.computed;
  return Number.parseFloat(computed?.['font-size'] ?? '') || 16;
};

const findColor = (text: string): [string, string] | undefined =>
  Object.entries(COLORS).find(([word]) => text.includes(word));

const guessChanges = (input: AnalystInput, text: string): Record<string, string> | null => {
  const color = findColor(text);
  if (color) {
    const property = TEXT_WORDS.test(text) ? 'color' : 'background-color';
    return { [property]: color[1] };
  }
  if (BIGGER.test(text)) return { 'font-size': `${Math.round(computedFontSize(input) * 1.25)}px` };
  if (SMALLER.test(text)) return { 'font-size': `${Math.round(computedFontSize(input) * 0.85)}px` };
  if (ROUNDED.test(text)) return { 'border-radius': '12px' };
  return null;
};

export class FakeAnalyst implements AiAnalyst {
  readonly name = 'fake';

  async analyze(input: AnalystInput): Promise<AnalystDecision> {
    const text = lastClientMessage(input);
    const changes = guessChanges(input, text);
    if (changes) {
      const summary = Object.entries(changes)
        .map(([property, value]) => `${property}: ${value}`)
        .join(', ');
      return {
        type: 'css_change',
        targetSelector: input.element.selector,
        changes,
        reply: `Önizlemeyi ekranında uyguladım (${summary}). Olmuş mu?`,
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
      reply: 'Tam olarak neyi değiştirmemi istersin? Örneğin rengi, yazı boyutunu ya da köşeleri.',
    };
  }
}
