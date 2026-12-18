import { isSourceFile, pageShowsText, planTextEdit, replaceOccurrence } from './text-locator.js';

const HTML = `<article><button>İncele</button></article>
<article><button>
  İncele
</button></article>
<article><button>İncele</button></article>`;

describe('planTextEdit: buton yazısını kaynak dosyada değiştirir', () => {
  it('tıklanan elementin sırasındaki yazıyı değiştirir, boşlukları korur', () => {
    const edit = planTextEdit([{ path: 'index.html', content: HTML }], 'İncele', 'Satın al', { count: 3, index: 1 });
    expect(edit?.path).toBe('index.html');
    expect(edit?.content).toBe(HTML.replace('\n  İncele\n', '\n  Satın al\n'));
  });

  it('yazı birden çok dosyada geçiyorsa emin olamaz, null döner', () => {
    const files = [
      { path: 'a.html', content: '<a>İncele</a>' },
      { path: 'b.html', content: '<a>İncele</a>' },
    ];
    expect(planTextEdit(files, 'İncele', 'Satın al', { count: 1, index: 0 })).toBeNull();
  });

  it('dosyadaki sayı sayfadakiyle tutmuyorsa null döner', () => {
    expect(planTextEdit([{ path: 'index.html', content: HTML }], 'İncele', 'X', { count: 2, index: 0 })).toBeNull();
  });

  it('başka bir yazının parçasını değiştirmez', () => {
    const content = '<p>Hemen İncele ve al</p><button>İncele</button>';
    const edit = planTextEdit([{ path: 'index.html', content }], 'İncele', 'Bak', { count: 1, index: 0 });
    expect(edit?.content).toBe('<p>Hemen İncele ve al</p><button>Bak</button>');
  });
});

describe('replaceOccurrence', () => {
  it('yeni yazıdaki HTML karakterlerini kaçışlar', () => {
    expect(replaceOccurrence('<b>Eski</b>', 'Eski', '<i>x</i> & y', 0)).toBe('<b>&lt;i&gt;x&lt;/i&gt; &amp; y</b>');
  });
});

describe('pageShowsText', () => {
  it('canlı sayfada yeni yazı görünüyor mu?', () => {
    expect(pageShowsText('<button>Satın al</button>', 'Satın al')).toBe(true);
    expect(pageShowsText('<button>İncele</button>', 'Satın al')).toBe(false);
  });
});

describe('isSourceFile', () => {
  it('kaynak dosyaları seçer, derleme klasörlerini atlar', () => {
    expect(isSourceFile('src/pages/index.html')).toBe(true);
    expect(isSourceFile('components/Card.tsx')).toBe(true);
    expect(isSourceFile('dist/index.html')).toBe(false);
    expect(isSourceFile('node_modules/x/index.html')).toBe(false);
    expect(isSourceFile('css/site.css')).toBe(false);
  });
});
