import postcss from 'postcss';

export type CssPatchResult = {
  content: string;
  /** Var olan bir kuralı mı düzenledik, dosyanın sonuna yeni kural mı ekledik? */
  mode: 'updated-rule' | 'appended-rule';
};

/**
 * CSS dosyasını metin olarak değil, gerçek bir CSS okuyucu (postcss) ile düzenler.
 * Böylece dosyanın geri kalanı (yorumlar, boşluklar, diğer kurallar) aynen korunur.
 *
 * - Dosyada tam olarak `selector` olan bir kural varsa (media query dışında), onun içindeki değerleri günceller.
 * - Yoksa dosyanın sonuna yeni bir kural ekler.
 */
export const patchCss = (
  source: string,
  selector: string,
  changes: Record<string, string>,
  note: string,
): CssPatchResult => {
  const root = postcss.parse(source);

  let target: postcss.Rule | undefined;
  root.walkRules((rule) => {
    const isTopLevel = rule.parent?.type === 'root';
    if (isTopLevel && rule.selector.trim() === selector.trim()) target = rule; // sonuncusu kazanır, CSS'te de öyle
  });

  if (target) {
    for (const [property, value] of Object.entries(changes)) {
      const existing = target.nodes.filter(
        (node): node is postcss.Declaration => node.type === 'decl' && node.prop === property,
      );
      if (existing.length) existing.at(-1)!.value = value;
      else target.append({ prop: property, value });
    }
    return { content: root.toString(), mode: 'updated-rule' };
  }

  const rule = postcss.rule({ selector });
  for (const [property, value] of Object.entries(changes)) rule.append({ prop: property, value });
  root.append(postcss.comment({ text: note }));
  root.append(rule);
  // Yeni kuralı önceki içerikten bir boş satırla ayır.
  root.last!.raws.before = '\n';
  (root.nodes.at(-2) as postcss.Comment).raws.before = '\n\n';
  const content = root.toString();
  return { content: content.endsWith('\n') ? content : `${content}\n`, mode: 'appended-rule' };
};

/** Canlı sitedeki CSS'te bu değişiklik var mı? (Deploy olmuş mu diye bakmak için.) */
export const isApplied = (source: string, selector: string, changes: Record<string, string>): boolean => {
  const root = postcss.parse(source);
  let target: postcss.Rule | undefined;
  root.walkRules((rule) => {
    if (rule.parent?.type === 'root' && rule.selector.trim() === selector.trim()) target = rule;
  });
  if (!target) return false;
  const rule = target;
  const normalize = (value: string) => value.replace(/\s+/g, ' ').trim().toLowerCase();
  return Object.entries(changes).every(([property, value]) => {
    const declarations = rule.nodes.filter(
      (node): node is postcss.Declaration => node.type === 'decl' && node.prop === property,
    );
    const last = declarations.at(-1);
    return last !== undefined && normalize(last.value) === normalize(value);
  });
};

/** Yorum metni CSS yorumunu bozmasın. */
export const toCssComment = (text: string): string => text.replace(/\*\//g, '* /').replace(/\s+/g, ' ').slice(0, 120);
