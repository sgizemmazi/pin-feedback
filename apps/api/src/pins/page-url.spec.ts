import { belongsToSite, normalizePageUrl } from './page-url.js';

describe('normalizePageUrl', () => {
  it('sorgu, çapa ve sondaki eğik çizgiyi atar', () => {
    expect(normalizePageUrl('https://site.com/hakkimizda/?ref=x#ekip')).toBe('https://site.com/hakkimizda');
    expect(normalizePageUrl('https://site.com/?a=1')).toBe('https://site.com/');
  });
});

describe('belongsToSite: müşteri sadece kendi sitesine yorum yapar', () => {
  it('aynı kökteki sayfaları kabul eder', () => {
    expect(belongsToSite('https://site.com/a/b', 'https://site.com')).toBe(true);
  });

  it('başka alan adını, alt alan adını, protokolü ve portu reddeder', () => {
    expect(belongsToSite('https://evil.com/', 'https://site.com')).toBe(false);
    expect(belongsToSite('https://shop.site.com/', 'https://site.com')).toBe(false);
    expect(belongsToSite('http://site.com/', 'https://site.com')).toBe(false);
    expect(belongsToSite('https://site.com:8443/', 'https://site.com')).toBe(false);
  });
});
