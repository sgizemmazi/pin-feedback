import type { ApiMessage, ApiPin, ApiProject, ApiProposal, ElementInspection } from '@pin/shared';
import { api } from '../lib/api';
import { buildAnchor } from './anchor';
import { createBubble, type AnchorRect } from './bubble';
import { captureScreenshot } from './screenshot';
import { h } from './dom';
import { inspectElement } from './inspector';
import { pendingProposalOf, renderComposer, renderInspection, renderThread } from './panel';
import { createPinLayer, PIN_SIZE, screenPositionOf } from './pins';
import { createPreview, parseDeclarations } from './preview';
import { OVERLAY_CSS } from './styles';

const HOST_TAG = 'pin-feedback-overlay';
const POLL_INTERVAL_MS = 1500;
const POLL_MAX_TRIES = 40; // ~1 dakika
const MAX_CONTEXT_RULES = 12;
const MAX_PREVIEW_ELEMENTS = 200;

/** AI'a gidecek CSS bilgisi: en etkili son kurallar, sonuç değerler. Okunamayan dosyalar atlanır. */
const MAX_TEXT_LENGTH = 300;

/** Sadece yazıdan oluşan elementler (buton, link, başlık gibi) güvenle yeniden yazılabilir. */
const isTextOnly = (element: Element) => element.children.length === 0 && Boolean(element.textContent?.trim());

/**
 * Elementin yazısı ve aynı yazıya sahip elementler arasındaki sırası.
 * Sayfada üç tane "İncele" varsa, PR'da hangisinin değişeceğini bu sıra söyler.
 */
const textInfoOf = (element: Element) => {
  if (!isTextOnly(element)) return { text: null, textEditable: false, textMatch: null };
  const text = element.textContent!.trim().slice(0, MAX_TEXT_LENGTH);
  const sameText = Array.from(document.body.querySelectorAll('*')).filter(
    (candidate) => isTextOnly(candidate) && candidate.textContent!.trim() === text,
  );
  return { text, textEditable: true, textMatch: { count: sameText.length, index: sameText.indexOf(element) } };
};

const toElementContext = (element: Element, inspection: ElementInspection) => ({
  ...textInfoOf(element),
  tagName: inspection.anchor.tagName,
  matchedRules: inspection.matchedRules.filter((rule) => !rule.unreadable).slice(-MAX_CONTEXT_RULES),
  inlineStyle: inspection.inlineStyle,
  computed: inspection.computed,
});

const elementsFor = (selector: string): HTMLElement[] => {
  try {
    return Array.from(document.querySelectorAll<HTMLElement>(selector)).slice(0, MAX_PREVIEW_ELEMENTS);
  } catch {
    return [];
  }
};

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

  const bubble = createBubble();

  const toolbarStatus = h('span', { class: 'toolbar-hint' }, 'Bir elemente tıkla');
  const exitButton = h('button', { type: 'button' }, 'Çık');
  const toolbar = h(
    'div',
    { class: 'toolbar' },
    h('span', { class: 'toolbar-dot' }),
    h('span', {}, 'Yorum modu'),
    toolbarStatus,
    h('span', { class: 'toolbar-hint' }, h('kbd', {}, 'Esc'), ' çıkış'),
    exitButton,
  );

  let active = false;
  let project: ApiProject | null = null;
  let pins: ApiPin[] = [];
  let openPinId: string | null = null;
  let hovered: Element | null = null;
  let selected: HTMLElement | null = null;
  let frame = 0;
  let pollTimer = 0;
  let pollingPinId: string | null = null;
  let composerCount = 0;

  const pinLayer = createPinLayer((pin) => openThread(pin.id));

  shadow.append(h('style', {}, OVERLAY_CSS), hover.box, selection.box, pinLayer.layer, bubble.element, toolbar);

  const isOwnEvent = (event: Event): boolean => event.target === host;

  const refresh = (): void => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      hover.show(hovered !== selected ? hovered : null);
      selection.show(selected);
      pinLayer.reposition();
      bubble.position();
    });
  };

  const renderPins = (): void => {
    pinLayer.render(pins, openPinId);
    toolbarStatus.textContent = pins.length ? `${pins.length} açık yorum · bir elemente tıkla` : 'Bir elemente tıkla';
  };

  const loadPins = async (): Promise<void> => {
    if (!project) return;
    const query = new URLSearchParams({ pageUrl: location.href });
    const result = await api<ApiPin[]>(`/projects/${project.id}/pins?${query}`);
    if (!result.ok) {
      toolbarStatus.textContent = result.message;
      return;
    }
    pins = result.data;
    renderPins();
  };

  /** Balon, pin ekranda nerede duruyorsa onun yanına bağlanır. */
  const pinAnchor = (pinId: string) => (): AnchorRect | null => {
    const pin = pins.find((candidate) => candidate.id === pinId);
    if (!pin) return null;
    const { left, top } = screenPositionOf(pin);
    return { left, top, width: PIN_SIZE, height: PIN_SIZE };
  };

  const elementAnchor = (element: Element) => (): AnchorRect => {
    const rect = element.getBoundingClientRect();
    return { left: rect.left, top: rect.top, width: rect.width, height: Math.min(rect.height, 40) };
  };

  const closePanel = (): void => {
    stopPolling();
    preview.revert();
    selected = null;
    openPinId = null;
    bubble.close();
    renderPins();
    refresh();
  };

  // ---------- Var olan bir balonun konuşması ----------

  const replacePin = (updated: ApiPin): void => {
    pins = pins.map((pin) => (pin.id === updated.id ? updated : pin));
    renderPins();
    if (openPinId === updated.id) openThread(updated.id);
  };

  const fetchPin = async (pinId: string): Promise<void> => {
    const result = await api<ApiPin>(`/pins/${pinId}`);
    if (result.ok) replacePin(result.data);
  };

  const stopPolling = (): void => {
    window.clearInterval(pollTimer);
    pollTimer = 0;
    pollingPinId = null;
  };

  /** AI arka planda çalışıyor; bitene kadar birkaç saniyede bir sorarız. */
  const startPolling = (pinId: string): void => {
    stopPolling();
    pollingPinId = pinId;
    let tries = 0;
    pollTimer = window.setInterval(async () => {
      tries += 1;
      const result = await api<ApiPin>(`/pins/${pinId}`);
      if (!result.ok || result.data.status !== 'AI_WORKING' || tries >= POLL_MAX_TRIES) stopPolling();
      if (result.ok) replacePin(result.data);
    }, POLL_INTERVAL_MS);
  };

  const replyTo = async (pinId: string, text: string): Promise<string | null> => {
    const result = await api<ApiMessage>(`/pins/${pinId}/messages`, 'POST', { body: text });
    if (!result.ok) return result.message;
    await fetchPin(pinId); // cevap AI'ı yeniden çalıştırmış olabilir
    return null;
  };

  const decide = async (proposal: ApiProposal, decision: 'APPROVED' | 'REJECTED'): Promise<string | null> => {
    const result = await api<ApiPin>(`/proposals/${proposal.id}/decision`, 'POST', { decision });
    if (!result.ok) return result.message;
    preview.revert(); // sitedeki gerçek değişiklik PR birleşince gelecek
    replacePin(result.data);
    return null;
  };

  function openThread(pinId: string): void {
    const pin = pins.find((candidate) => candidate.id === pinId);
    if (!pin) return;
    preview.revert();
    selected = null;
    openPinId = pin.id;
    bubble.open({
      key: `pin:${pin.id}`,
      title: [h('span', { class: 'bubble-number', 'data-status': pin.status }, String(pin.number)), 'Yorum'],
      content: renderThread(pin, { onReply: (text) => replyTo(pin.id, text), onDecide: decide }),
      anchor: pinAnchor(pin.id),
      scroll: 'bottom', // en yeni mesaj görünsün
    });

    // Madde 10: AI'ın önerisi müşterinin ekranında canlı uygulanır.
    const proposal = pendingProposalOf(pin);
    if (proposal) {
      if (Object.keys(proposal.cssChanges).length) preview.apply(elementsFor(proposal.targetSelector), proposal.cssChanges);
      // Yazı her zaman sadece tıklanan elemente uygulanır.
      const [target] = elementsFor(pin.selector);
      if (proposal.textChange && target && isTextOnly(target)) preview.applyText(target, proposal.textChange.to);
    }

    if (pin.status === 'AI_WORKING' && pollingPinId !== pin.id) startPolling(pin.id);
    renderPins();
    refresh();
  }

  // ---------- Yeni balon ----------

  const createPin = async (element: HTMLElement, inspection: ElementInspection, text: string): Promise<string | null> => {
    if (!project) return 'Proje bulunamadı.';
    preview.revert(); // "Teknik detay"daki deneme önizlemesi kaydedilmesin
    selection.show(null);
    hover.show(null);
    const screenshot = await captureScreenshot(host, element);
    const anchor = buildAnchor(element);
    const result = await api<ApiPin>(`/projects/${project.id}/pins`, 'POST', {
      pageUrl: location.href,
      selector: anchor.selector,
      textSnippet: anchor.textSnippet ?? undefined,
      positionX: Math.min(1, Math.max(0, anchor.relativePosition.x)),
      positionY: Math.min(1, Math.max(0, anchor.relativePosition.y)),
      elementContext: toElementContext(element, inspection),
      screenshot: screenshot ?? undefined,
      body: text,
    });
    if (!result.ok) return result.message;
    pins = [...pins, result.data];
    openThread(result.data.id);
    return null;
  };

  const handlePreview = (input: string): string | null => {
    if (!selected) return 'Önce bir element seç.';
    const { valid, invalid } = parseDeclarations(input);
    if (!Object.keys(valid).length) return 'Geçerli bir CSS bildirimi bulunamadı. Örnek: color: red';
    preview.apply(selected, valid);
    refresh();
    return invalid.length ? `Uygulanmayanlar: ${invalid.join(', ')}` : null;
  };

  const handleRevert = (): void => {
    preview.revert();
    refresh();
  };

  const openComposer = (element: HTMLElement): void => {
    const inspection = inspectElement(element);
    const details = h(
      'details',
      { class: 'tech-details' },
      h('summary', {}, 'Teknik detay'),
      ...renderInspection(inspection, { onPreview: handlePreview, onRevert: handleRevert }),
    );
    composerCount += 1;
    bubble.open({
      key: `new:${composerCount}`,
      title: ['Yeni yorum ', h('code', {}, `<${inspection.anchor.tagName}>`)],
      content: [renderComposer((text) => createPin(element, inspection, text)), details],
      anchor: elementAnchor(element),
      scroll: 'top',
    });
  };

  // ---------- Sayfa olayları ----------

  const onMouseMove = (event: MouseEvent): void => {
    if (isOwnEvent(event)) return;
    hovered = event.target instanceof Element ? event.target : null;
    refresh();
  };

  const onClick = (event: MouseEvent): void => {
    if (isOwnEvent(event)) return;
    event.preventDefault();
    event.stopPropagation();
    if (!(event.target instanceof HTMLElement)) return;
    if (selected !== event.target) preview.revert();
    selected = event.target;
    openPinId = null;
    renderPins();
    openComposer(selected);
    refresh();
  };

  /** Sitenin kendi tıklama davranışları (link, form) yorum modunda tetiklenmesin. */
  const swallow = (event: Event): void => {
    if (isOwnEvent(event)) return;
    event.preventDefault();
    event.stopPropagation();
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return;
    if (bubble.isOpen()) closePanel();
    else deactivate();
  };

  const listeners: [string, EventListener][] = [
    ['mousemove', onMouseMove as EventListener],
    ['click', onClick as EventListener],
    ['mousedown', swallow],
    ['mouseup', swallow],
    ['submit', swallow],
    ['keydown', onKeyDown as EventListener],
    ['scroll', refresh],
  ];

  const activate = (nextProject: ApiProject): void => {
    if (active) return;
    active = true;
    project = nextProject;
    document.documentElement.append(host);
    for (const [type, listener] of listeners) document.addEventListener(type, listener, true);
    window.addEventListener('resize', refresh);
    void loadPins();
  };

  /** Madde 8: eklenti kapanınca balonlar da sayfadan kalkar. */
  function deactivate(): void {
    if (!active) return;
    active = false;
    closePanel();
    hovered = null;
    pins = [];
    for (const [type, listener] of listeners) document.removeEventListener(type, listener, true);
    window.removeEventListener('resize', refresh);
    host.remove();
  }

  bubble.closeButton.addEventListener('click', closePanel);
  exitButton.addEventListener('click', deactivate);

  return {
    toggle: (nextProject: ApiProject): void => (active ? deactivate() : activate(nextProject)),
    isActive: (): boolean => active,
  };
};
