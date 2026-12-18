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

type ElementState = { hadStyleAttribute: boolean; saved: Map<string, SavedValue> };

/**
 * Değişikliği sadece müşterinin tarayıcısında, inline style olarak uygular.
 * Birden fazla elemente (örn. bütün .btn-primary butonları) uygulanabilir.
 * Orijinal değerleri saklar; revert ile sayfa eski haline döner.
 */
export const createPreview = () => {
  const states = new Map<HTMLElement, ElementState>();
  /** Yazısı değiştirilen elementler ve orijinal yazıları */
  const originalTexts = new Map<HTMLElement, string>();

  const revertTexts = (): void => {
    for (const [element, text] of originalTexts) element.textContent = text;
    originalTexts.clear();
  };

  const revert = (): void => {
    revertTexts();
    for (const [element, { hadStyleAttribute, saved }] of states) {
      for (const [property, original] of saved) {
        if (original.value) element.style.setProperty(property, original.value, original.priority);
        else element.style.removeProperty(property);
      }
      if (!hadStyleAttribute && !element.style.length) element.removeAttribute('style');
    }
    states.clear();
  };

  const applyTo = (element: HTMLElement, declarations: Record<string, string>): void => {
    let state = states.get(element);
    if (!state) {
      state = { hadStyleAttribute: element.hasAttribute('style'), saved: new Map() };
      states.set(element, state);
    }
    for (const [property, value] of Object.entries(declarations)) {
      if (!CSS.supports(property, value)) continue;
      if (!state.saved.has(property)) {
        state.saved.set(property, {
          value: element.style.getPropertyValue(property),
          priority: element.style.getPropertyPriority(property),
        });
      }
      element.style.setProperty(property, value, 'important');
    }
  };

  const apply = (elements: HTMLElement | HTMLElement[], declarations: Record<string, string>): void => {
    const targets = Array.isArray(elements) ? elements : [elements];
    const isSameTargets = targets.length === states.size && targets.every((element) => states.has(element));
    if (!isSameTargets) revert();
    for (const element of targets) applyTo(element, declarations);
  };

  /** Elementin yazısını geçici olarak değiştirir. textContent kullanılır: HTML olarak yorumlanmaz. */
  const applyText = (element: HTMLElement, text: string): void => {
    if (!originalTexts.has(element)) originalTexts.set(element, element.textContent ?? '');
    element.textContent = text;
  };

  const hasChanges = (): boolean => states.size > 0 || originalTexts.size > 0;

  return { apply, applyText, revert, hasChanges };
};
