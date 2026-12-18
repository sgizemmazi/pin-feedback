import { sanitizeChanges, sanitizeText } from './css-safety.js';

describe("sanitizeChanges: AI'ın CSS önerisini süzer", () => {
  it('izin verilen özellikleri geçirir, adları küçültür', () => {
    expect(sanitizeChanges({ 'Background-Color': '#dc2626', 'font-size': '18px' })).toEqual({
      'background-color': '#dc2626',
      'font-size': '18px',
    });
  });

  it('listede olmayan özellikleri atar', () => {
    expect(sanitizeChanges({ position: 'fixed', behavior: 'x', color: 'red' })).toEqual({ color: 'red' });
  });

  it('tehlikeli değerleri atar: url(), javascript:, @import, kod kaçışı', () => {
    expect(
      sanitizeChanges({
        'background-color': 'url(https://evil.example/x.png)',
        color: 'red; } body { display:none',
        'border-color': 'javascript:alert(1)',
        'font-size': '@import "x"',
      }),
    ).toEqual({});
  });

  it('!important ekini siler, yazı olmayan değerleri atar', () => {
    expect(sanitizeChanges({ color: 'red !important', 'font-size': 18 })).toEqual({ color: 'red' });
  });
});

describe('sanitizeText: yeni buton yazısını süzer', () => {
  it('HTML etiketlerini ve fazla boşluğu temizler', () => {
    expect(sanitizeText('  <b>Satın</b>   al  ')).toBe('Satın al');
  });

  it('script denemesinden geriye sadece düz yazı kalır', () => {
    expect(sanitizeText('<script>alert(1)</script>')).toBe('alert(1)');
  });

  it('boş, çok uzun ya da yazı olmayan değerde null döner', () => {
    expect(sanitizeText('   ')).toBeNull();
    expect(sanitizeText('a'.repeat(121))).toBeNull();
    expect(sanitizeText(42)).toBeNull();
  });
});
