/**
 * Tarayıcıdaki CSS adresini (https://site.com/assets/css/site.css?v=3) repodaki dosyaya eşler.
 * Sitenin dosya yolu ile repodaki yol farklı başlayabilir (örn. repo kökünde "public/" ya da "apps/web/"),
 * bu yüzden yolun sonundan eşleşen en uzun dosyayı seçeriz.
 */
export const findRepoPath = (sourceHref: string, repoFiles: string[]): string | null => {
  let pathname: string;
  try {
    pathname = new URL(sourceHref).pathname;
  } catch {
    return null;
  }
  const segments = pathname.split('/').filter(Boolean).map(decodeURIComponent);
  if (!segments.length) return null;

  // En uzun sondan eşleşmeyi ara: "assets/css/site.css", sonra "css/site.css", sonra "site.css".
  for (let start = 0; start < segments.length; start += 1) {
    const suffix = segments.slice(start).join('/');
    const matches = repoFiles.filter((file) => file === suffix || file.endsWith(`/${suffix}`));
    if (matches.length === 1) return matches[0]!;
    if (matches.length > 1) {
      // Birden çok aday varsa derleme klasörlerini ele (dist, build...) ve en kısa yolu seç.
      const sources = matches.filter((file) => !/(^|\/)(dist|build|node_modules|\.next|out)\//.test(file));
      const candidates = sources.length ? sources : matches;
      return [...candidates].sort((a, b) => a.length - b.length)[0]!;
    }
  }
  return null;
};
