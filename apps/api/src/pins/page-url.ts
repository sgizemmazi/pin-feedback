/**
 * Aynı sayfanın farklı yazılışlarını tek hale getirir.
 * "https://site.com/hakkimizda?ref=x#ekip" → "https://site.com/hakkimizda"
 */
export const normalizePageUrl = (url: string): string => {
  const { origin, pathname } = new URL(url);
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return `${origin}${path}`;
};

/** Sayfa, projenin sitesine mi ait? (Madde 4: müşteri sadece kendi sitesine yorum yapar.) */
export const belongsToSite = (pageUrl: string, siteUrl: string): boolean =>
  new URL(pageUrl).origin === new URL(siteUrl).origin;
