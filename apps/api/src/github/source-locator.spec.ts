import { planEdit } from './edit-plan.js';
import { findRepoPath } from './source-locator.js';

describe('findRepoPath: tarayıcıdaki CSS adresini repodaki dosyaya eşler', () => {
  const files = ['README.md', 'apps/extension/demo/css/site.css', 'dist/css/site.css', 'apps/web/css/other.css'];

  it('yolun sonundan eşleşen dosyayı bulur, sorgu parametresini yok sayar', () => {
    expect(findRepoPath('http://localhost:5555/css/site.css?v=3', files)).toBe('apps/extension/demo/css/site.css');
  });

  it('eşleşme yoksa ya da adres bozuksa null döner', () => {
    expect(findRepoPath('https://site.com/css/missing.css', files)).toBeNull();
    expect(findRepoPath('bozuk adres', files)).toBeNull();
  });
});

describe('planEdit: değişiklik hangi dosyaya ve kurala yazılacak?', () => {
  const context = {
    matchedRules: [
      { selectorText: '.btn', sourceHref: 'https://site.com/css/base.css' },
      { selectorText: '.btn-primary', sourceHref: 'https://site.com/css/site.css' },
      { selectorText: 'button', sourceHref: null },
    ],
  };

  it('AI var olan bir kuralı hedeflediyse o kuralın dosyası', () => {
    expect(planEdit(context, '.btn')).toEqual({ sourceHref: 'https://site.com/css/base.css', selector: '.btn' });
  });

  it('sadece tıklanan element hedeflendiyse son dış CSS dosyası', () => {
    expect(planEdit(context, 'article:nth-of-type(2) > button')).toEqual({
      sourceHref: 'https://site.com/css/site.css',
      selector: 'article:nth-of-type(2) > button',
    });
  });

  it('dış CSS dosyası yoksa (sadece <style>) null', () => {
    expect(planEdit({ matchedRules: [{ selectorText: 'p', sourceHref: null }] }, 'p')).toBeNull();
    expect(planEdit(null, 'p')).toBeNull();
  });
});
