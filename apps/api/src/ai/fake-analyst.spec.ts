import type { AnalystInput } from './analyst.types.js';
import { FakeAnalyst } from './fake-analyst.js';

const input = (text: string, overrides: Partial<AnalystInput['element']> = {}, history: AnalystInput['conversation'] = []): AnalystInput => ({
  conversation: [...history, { from: 'client', text }],
  element: { selector: 'button.btn', textSnippet: 'İncele', pageUrl: 'https://site.com/', text: 'İncele', textEditable: true, ...overrides },
  context: { computed: { 'font-size': '16px' } },
  previousProposals: [],
});

describe('FakeAnalyst: anahtarsız taklit AI', () => {
  const analyst = new FakeAnalyst();

  it('renk isteğini arka plan rengine çevirir', async () => {
    const decision = await analyst.analyze(input('Bu buton kırmızı olsun'));
    expect(decision).toMatchObject({ type: 'ui_change', changes: { 'background-color': '#dc2626' }, newText: null });
  });

  it('"yazısı kırmızı olsun" yazı rengidir, yeni yazı değil', async () => {
    const decision = await analyst.analyze(input('yazısı kırmızı olsun'));
    expect(decision).toMatchObject({ type: 'ui_change', changes: { color: '#dc2626' }, newText: null });
  });

  it('tırnak içindeki yazı her zaman yeni yazıdır', async () => {
    const decision = await analyst.analyze(input('Yazısı "Kırmızı kampanya" olsun'));
    expect(decision).toMatchObject({ type: 'ui_change', changes: {}, newText: 'Kırmızı kampanya' });
  });

  it('içinde başka element olan yazıyı değiştirmez, task açar', async () => {
    const decision = await analyst.analyze(input('Yazısı "Satın al" olsun', { textEditable: false }));
    expect(decision.type).toBe('task');
  });

  it('anlamadığında önce sorar, ikinci seferde task açar', async () => {
    expect((await analyst.analyze(input('Bunu güzelleştir'))).type).toBe('question');
    const second = await analyst.analyze(input('Daha modern olsun', {}, [
      { from: 'client', text: 'Bunu güzelleştir' },
      { from: 'ai', text: 'Neyi değiştireyim?' },
    ]));
    expect(second.type).toBe('task');
  });

  it('büyüt isteğini mevcut yazı boyutuna göre hesaplar', async () => {
    const decision = await analyst.analyze(input('biraz büyüt'));
    expect(decision).toMatchObject({ type: 'ui_change', changes: { 'font-size': '20px' } });
  });
});
