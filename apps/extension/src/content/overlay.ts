import { h } from './dom';
import { inspectElement } from './inspector';
import { renderInspection } from './panel';
import { createPreview, parseDeclarations } from './preview';
import { OVERLAY_CSS } from './styles';

const HOST_TAG = 'pin-feedback-overlay';

const createHighlight = () => {
  const label = h('span', { class: 'highlight-label' });
  const box = h('div', { class: 'highlight' }, label);

  const show = (element: Element | null): void => {
    if (!element) {
      box.style.display = 'none';
      return;
    }
    const rect = element.getBoundingClientRect();
    Object.assign(box.style, {
      display: 'block',
      top: `${rect.top}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
    });
    label.textContent = `${element.tagName.toLowerCase()}  ${Math.round(rect.width)}×${Math.round(rect.height)}`;
  };

  return { box, show };
};

/**
 * Sayfanın üstündeki katman. Kendi stillerinin siteyle çakışmaması için
 * her şey kapalı bir Shadow DOM içinde çizilir.
 */
export const createOverlay = () => {
  const host = document.createElement(HOST_TAG);
  const shadow = host.attachShadow({ mode: 'closed' });
  const preview = createPreview();

  const hover = createHighlight();
  const selection = createHighlight();
  selection.box.classList.add('is-selected');

  const panelTitle = h('div', { class: 'panel-title' });
  const panelBody = h('div', { class: 'panel-body' });
  const closePanelButton = h('button', { type: 'button' }, 'Kapat');
  const panel = h(
    'aside',
    { class: 'panel', hidden: '' },
    h('div', { class: 'panel-header' }, panelTitle, closePanelButton),
    panelBody,
  );

  const exitButton = h('button', { type: 'button' }, 'Çık');
  const toolbar = h(
    'div',
    { class: 'toolbar' },
    h('span', { class: 'toolbar-dot' }),
    h('span', {}, 'Yorum modu'),
    h('span', { class: 'toolbar-hint' }, 'Bir elemente tıkla · ', h('kbd', {}, 'Esc'), ' çıkış'),
    exitButton,
  );

  shadow.append(h('style', {}, OVERLAY_CSS), hover.box, selection.box, panel, toolbar);

  let active = false;
  let hovered: Element | null = null;
  let selected: HTMLElement | null = null;
  let frame = 0;

  const isOwnEvent = (event: Event): boolean => event.target === host;

  const refreshHighlights = (): void => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      hover.show(hovered !== selected ? hovered : null);
      selection.show(selected);
    });
  };

  const handlePreview = (input: string): string | null => {
    if (!selected) return 'Önce bir element seç.';
    const { valid, invalid } = parseDeclarations(input);
    if (!Object.keys(valid).length) return 'Geçerli bir CSS bildirimi bulunamadı. Örnek: color: red';
    preview.apply(selected, valid);
    refreshHighlights();
    return invalid.length ? `Uygulanmayanlar: ${invalid.join(', ')}` : null;
  };

  const handleRevert = (): void => {
    preview.revert();
    refreshHighlights();
  };

  const openPanel = (element: HTMLElement): void => {
    const inspection = inspectElement(element);
    panelTitle.replaceChildren('Seçilen: ', h('code', {}, `<${inspection.anchor.tagName}>`));
    panelBody.replaceChildren(
      ...renderInspection(inspection, { onPreview: handlePreview, onRevert: handleRevert }),
    );
    panelBody.scrollTop = 0;
    panel.hidden = false;
  };

  const clearSelection = (): void => {
    preview.revert();
    selected = null;
    panel.hidden = true;
    refreshHighlights();
  };

  const onMouseMove = (event: MouseEvent): void => {
    if (isOwnEvent(event)) return;
    hovered = event.target instanceof Element ? event.target : null;
    refreshHighlights();
  };

  const onClick = (event: MouseEvent): void => {
    if (isOwnEvent(event)) return;
    event.preventDefault();
    event.stopPropagation();
    if (!(event.target instanceof HTMLElement)) return;
    if (selected !== event.target) preview.revert();
    selected = event.target;
    openPanel(selected);
    refreshHighlights();
  };

  /** Sitenin kendi tıklama davranışları (link, form) yorum modunda tetiklenmesin. */
  const swallow = (event: Event): void => {
    if (isOwnEvent(event)) return;
    event.preventDefault();
    event.stopPropagation();
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return;
    if (selected) clearSelection();
    else deactivate();
  };

  const listeners: [string, EventListener][] = [
    ['mousemove', onMouseMove as EventListener],
    ['click', onClick as EventListener],
    ['mousedown', swallow],
    ['mouseup', swallow],
    ['submit', swallow],
    ['keydown', onKeyDown as EventListener],
    ['scroll', refreshHighlights],
  ];

  const activate = (): void => {
    if (active) return;
    active = true;
    document.documentElement.append(host);
    for (const [type, listener] of listeners) document.addEventListener(type, listener, true);
    window.addEventListener('resize', refreshHighlights);
  };

  function deactivate(): void {
    if (!active) return;
    active = false;
    clearSelection();
    hovered = null;
    for (const [type, listener] of listeners) document.removeEventListener(type, listener, true);
    window.removeEventListener('resize', refreshHighlights);
    host.remove();
  }

  closePanelButton.addEventListener('click', clearSelection);
  exitButton.addEventListener('click', deactivate);

  return {
    toggle: (): void => (active ? deactivate() : activate()),
    isActive: (): boolean => active,
  };
};
