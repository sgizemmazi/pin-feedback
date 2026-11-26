type ContextRule = { selectorText?: unknown; sourceHref?: unknown };

export type EditPlan = {
  /** Değişikliğin yazılacağı CSS dosyasının tarayıcıdaki adresi */
  sourceHref: string;
  /** Dosyada düzenlenecek ya da eklenecek kural */
  selector: string;
};

const rulesOf = (context: unknown): { selectorText: string; sourceHref: string }[] => {
  const rules = (context as { matchedRules?: unknown } | null)?.matchedRules;
  if (!Array.isArray(rules)) return [];
  return (rules as ContextRule[]).flatMap((rule) =>
    typeof rule.selectorText === 'string' && typeof rule.sourceHref === 'string'
      ? [{ selectorText: rule.selectorText, sourceHref: rule.sourceHref }]
      : [],
  );
};

/**
 * Değişiklik hangi dosyaya, hangi kurala yazılacak?
 * 1. AI aynı türdeki bütün elementleri hedeflediyse (örn. ".btn-primary"), o kuralın bulunduğu dosya.
 * 2. Sadece tıklanan element hedeflendiyse, elemente uygulanan son dış CSS dosyası; kural dosyanın sonuna eklenir.
 * <style> etiketindeki ya da başka domaindeki CSS'ler PR'la değiştirilemez: o zaman null.
 */
export const planEdit = (context: unknown, targetSelector: string): EditPlan | null => {
  const rules = rulesOf(context);
  const exact = rules.find((rule) => rule.selectorText === targetSelector);
  if (exact) return { sourceHref: exact.sourceHref, selector: targetSelector };
  const last = rules.at(-1);
  return last ? { sourceHref: last.sourceHref, selector: targetSelector } : null;
};
