type SavedValue = { value: string; priority: string };

export type ParsedDeclarations = {
  valid: Record<string, string>;
  invalid: string[];
};

/** "background-color: red; padding: 12px" gibi bir girdiyi ayrıştırır. */
export const parseDeclarations = (input: string): ParsedDeclarations => {
  const valid: Record<string, string> = {};
  const invalid: string[] = [];

  for (const chunk of input.split(';')) {
    const trimmed = chunk.trim();
    if (!trimmed) continue;
    const separatorIndex = trimmed.indexOf(':');
    const property = trimmed.slice(0, separatorIndex).trim().toLowerCase();
    const value = trimmed.slice(separatorIndex + 1).trim();
    const isValid = separatorIndex > 0 && value !== '' && CSS.supports(property, value);
    if (isValid) valid[property] = value;
    else invalid.push(trimmed);
  }
  return { valid, invalid };
};

/**
 * Değişikliği sadece müşterinin tarayıcısında, inline style olarak uygular.
 * Orijinal değerleri saklar; revert ile sayfa eski haline döner.
 */
export const createPreview = () => {
  let target: HTMLElement | null = null;
  let hadStyleAttribute = false;
  const saved = new Map<string, SavedValue>();

  const revert = (): void => {
    if (!target) return;
    for (const [property, original] of saved) {
      if (original.value) target.style.setProperty(property, original.value, original.priority);
      else target.style.removeProperty(property);
    }
    if (!hadStyleAttribute && !target.style.length) target.removeAttribute('style');
    saved.clear();
    target = null;
  };

  const apply = (element: HTMLElement, declarations: Record<string, string>): void => {
    if (target !== element) {
      revert();
      hadStyleAttribute = element.hasAttribute('style');
    }
    target = element;
    for (const [property, value] of Object.entries(declarations)) {
      if (!saved.has(property)) {
        saved.set(property, {
          value: element.style.getPropertyValue(property),
          priority: element.style.getPropertyPriority(property),
        });
      }
      element.style.setProperty(property, value, 'important');
    }
  };

  const hasChanges = (): boolean => saved.size > 0;

  return { apply, revert, hasChanges };
};
