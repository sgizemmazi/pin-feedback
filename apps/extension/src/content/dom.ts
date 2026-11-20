type Child = Node | string | null | undefined | false;

/**
 * Küçük bir element oluşturucu. Sayfadan gelen metinler (selector, içerik)
 * her zaman textContent olarak eklenir; innerHTML kullanılmaz.
 */
export const h = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Record<string, string> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  for (const child of children) if (child) element.append(child);
  return element;
};
