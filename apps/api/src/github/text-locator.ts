/**
 * Bir elementin yazısını repodaki kaynak dosyada bulur ve değiştirir.
 *
 * Sadece "bir etiketin tek içeriği olan" yazıları arar: >İncele< gibi.
 * Aynı yazı sayfada birden çok kez geçiyorsa (3 tane "İncele" butonu), müşterinin
 * tıkladığı elementin sayfadaki sırasını kullanırız: statik HTML'de sayfadaki sıra ile dosyadaki sıra aynıdır.
 * Emin olamadığımız her durumda null döneriz; o zaman iş developer'a gider.
 */

const SOURCE_FILE = /\.(html?|php|vue|svelte|astro|jsx|tsx|njk|hbs|liquid|erb|twig)$/i;
const IGNORED_DIR = /(^|\/)(node_modules|dist|build|\.next|out|vendor|coverage)\//;
export const MAX_SOURCE_FILES = 60;

export const isSourceFile = (path: string) => SOURCE_FILE.test(path) && !IGNORED_DIR.test(path);

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** >  İncele  < biçimindeki eşleşmeler; boşluklar korunur. */
const textPattern = (text: string) =>
  new RegExp(`>(\\s*)${escapeRegExp(text).replace(/\s+/g, '\\s+')}(\\s*)<`, 'g');

export const countOccurrences = (source: string, text: string): number => [...source.matchAll(textPattern(text))].length;

/** `index`. eşleşmeyi yeni yazıyla değiştirir (0'dan sayılır). */
export const replaceOccurrence = (source: string, text: string, newText: string, index: number): string => {
  let seen = -1;
  return source.replace(textPattern(text), (match, before: string, after: string) => {
    seen += 1;
    return seen === index ? `>${before}${escapeHtml(newText)}${after}<` : match;
  });
};

export type TextOnPage = {
  /** Sayfada bu yazıya sahip kaç element var */
  count: number;
  /** Tıklanan element bunların kaçıncısı (0'dan) */
  index: number;
};

export type TextEdit = { path: string; content: string };

/**
 * Yazının geçtiği tek bir dosya bulunmalı ve o dosyadaki geçiş sayısı sayfadakiyle aynı olmalı.
 * Böylece "kaçıncı İncele" sorusunun cevabı güvenilir olur.
 */
export const planTextEdit = (
  files: { path: string; content: string }[],
  from: string,
  to: string,
  onPage: TextOnPage,
): TextEdit | null => {
  const matching = files
    .map((file) => ({ ...file, count: countOccurrences(file.content, from) }))
    .filter((file) => file.count > 0);

  if (matching.length !== 1) return null;
  const [file] = matching;
  if (file!.count !== onPage.count || onPage.index < 0 || onPage.index >= onPage.count) return null;
  return { path: file!.path, content: replaceOccurrence(file!.content, from, to, onPage.index) };
};

/** Canlı sayfada yeni yazı görünüyor mu? */
export const pageShowsText = (html: string, text: string): boolean => countOccurrences(html, escapeHtml(text)) > 0;
