/**
 * AI'ın önerdiği CSS'i müşterinin tarayıcısına göndermeden önce süzer.
 * Sadece basit görsel özelliklere izin verilir; tehlikeli değerler atılır.
 * Madde 11: AI sadece basit UI işleri yapar.
 */
export const ALLOWED_PROPERTIES = new Set([
  'color',
  'background-color',
  'font-size',
  'font-weight',
  'font-style',
  'letter-spacing',
  'line-height',
  'text-align',
  'text-decoration',
  'text-transform',
  'padding',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'margin',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'border',
  'border-color',
  'border-width',
  'border-style',
  'border-radius',
  'opacity',
  'box-shadow',
  'width',
  'height',
  'max-width',
  'gap',
]);

const MAX_VALUE_LENGTH = 100;
const FORBIDDEN_VALUE = /url\(|expression|javascript:|@import|[<>{};\\]/i;

const MAX_TEXT_LENGTH = 120;

/**
 * Yeni yazıyı süzer: tek satır, kısa, HTML yok.
 * Sayfaya her zaman textContent ile yazılır; yine de etiket karakterleri baştan atılır.
 */
export const sanitizeText = (text: unknown): string | null => {
  if (typeof text !== 'string') return null;
  const clean = text.replace(/<[^>]*>/g, '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
  return clean && clean.length <= MAX_TEXT_LENGTH ? clean : null;
};

export const sanitizeChanges = (changes: Record<string, unknown>): Record<string, string> => {
  const safe: Record<string, string> = {};
  for (const [rawProperty, rawValue] of Object.entries(changes)) {
    const property = rawProperty.trim().toLowerCase();
    if (!ALLOWED_PROPERTIES.has(property) || typeof rawValue !== 'string') continue;
    const value = rawValue.replace(/!important/gi, '').trim();
    if (!value || value.length > MAX_VALUE_LENGTH || FORBIDDEN_VALUE.test(value)) continue;
    safe[property] = value;
  }
  return safe;
};
