import { isApplied, patchCss, toCssComment } from './css-patcher.js';

const SOURCE = `/* Site */
.btn { color: #111; padding: 8px; }

@media (max-width: 600px) {
  .btn { color: blue; }
}
`;

describe('patchCss: onaylanan değişikliği CSS dosyasına yazar', () => {
  it('kural varsa sadece değeri değiştirir, dosyanın geri kalanına dokunmaz', () => {
    const result = patchCss(SOURCE, '.btn', { color: '#dc2626' }, 'not');
    expect(result.mode).toBe('updated-rule');
    expect(result.content).toContain('.btn { color: #dc2626; padding: 8px; }');
    expect(result.content).toContain('/* Site */');
    // Media query içindeki kural aynen kalır.
    expect(result.content).toContain('  .btn { color: blue; }');
  });

  it('kuralda olmayan özelliği kurala ekler', () => {
    const result = patchCss(SOURCE, '.btn', { 'border-radius': '12px' }, 'not');
    expect(result.content).toMatch(/\.btn \{ color: #111; padding: 8px;\s*border-radius: 12px;?\s*\}/);
  });

  it('kural yoksa açıklamasıyla birlikte dosyanın sonuna ekler', () => {
    const result = patchCss(SOURCE, 'section.hero h1', { 'font-size': '38px' }, 'Pin Feedback #42');
    expect(result.mode).toBe('appended-rule');
    expect(result.content.endsWith('\n')).toBe(true);
    expect(result.content).toMatch(/\/\* Pin Feedback #42 \*\/\nsection\.hero h1 \{\s*font-size: 38px;?\s*\}\n$/);
  });
});

describe('isApplied: değişiklik canlı sitede mi?', () => {
  it('son geçerli değeri büyük-küçük harf ve boşluk farkı gözetmeden karşılaştırır', () => {
    const live = '.btn { color: #111; }\n.btn { color: #DC2626 ; }';
    expect(isApplied(live, '.btn', { color: '#dc2626' })).toBe(true);
  });

  it('kural yoksa ya da değer farklıysa false döner', () => {
    expect(isApplied(SOURCE, '.card', { color: 'red' })).toBe(false);
    expect(isApplied(SOURCE, '.btn', { color: 'red' })).toBe(false);
  });

  it('sadece media query dışındaki kurala bakar', () => {
    expect(isApplied(SOURCE, '.btn', { color: 'blue' })).toBe(false);
  });
});

describe('toCssComment', () => {
  it('müşteri yorumu CSS yorumunu kapatıp kod enjekte edemez', () => {
    expect(toCssComment('kırmızı */ body{display:none} /*')).not.toContain('*/');
  });
});
