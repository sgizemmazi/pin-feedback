import { h } from './dom';

/** Balonun bağlanacağı nokta: bir pin ya da seçilen element, ekran koordinatlarında. */
export type AnchorRect = { left: number; top: number; width: number; height: number };

const WIDTH = 340;
const GAP = 12; // pin ile balon arası
const MARGIN = 12; // ekran kenarına en az bu kadar uzak dur
const TAIL_INSET = 18; // kuyruk balonun köşesine bu kadar yaklaşabilir
const BOTTOM_SAFE = 84; // alttaki "Yorum modu" çubuğunun üstünde kal

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

const closeIcon = () => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M18 6 6 18M6 6l12 12');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '2');
  path.setAttribute('stroke-linecap', 'round');
  svg.append(path);
  return svg;
};

/**
 * Figma yorumu gibi, pinin hemen yanında açılan konuşma balonu.
 * Sağda yer varsa sağa, yoksa sola açılır; ekranın dışına taşmaz.
 * Sayfa kaydırıldıkça pini takip eder.
 */
export const createBubble = () => {
  const title = h('div', { class: 'bubble-title' });
  const body = h('div', { class: 'bubble-body' });
  const closeButton = h('button', { type: 'button', class: 'icon-button', 'aria-label': 'Kapat' }, closeIcon());
  const tail = h('span', { class: 'bubble-tail', 'aria-hidden': 'true' });
  const element = h(
    'div',
    { class: 'bubble', role: 'dialog', 'aria-modal': 'false', hidden: '' },
    tail,
    h('div', { class: 'bubble-header' }, title, closeButton),
    body,
  );

  let getAnchor: (() => AnchorRect | null) | null = null;
  let openKey: string | null = null;

  const position = (): void => {
    const anchor = getAnchor?.();
    if (element.hidden || !anchor) return;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const height = element.offsetHeight;
    const spaceRight = viewportWidth - (anchor.left + anchor.width) - GAP - MARGIN;
    const spaceLeft = anchor.left - GAP - MARGIN;
    const opensRight = spaceRight >= WIDTH || spaceRight >= spaceLeft;

    const left = clamp(
      opensRight ? anchor.left + anchor.width + GAP : anchor.left - GAP - WIDTH,
      MARGIN,
      viewportWidth - WIDTH - MARGIN,
    );
    const top = clamp(anchor.top - TAIL_INSET + anchor.height / 2 - 6, MARGIN, viewportHeight - height - BOTTOM_SAFE);
    const tailTop = clamp(anchor.top + anchor.height / 2 - top, TAIL_INSET, height - TAIL_INSET);

    element.style.left = `${left}px`;
    element.style.top = `${top}px`;
    element.dataset.side = opensRight ? 'right' : 'left';
    tail.style.top = `${tailTop}px`;
    // Büyüme animasyonu pinin olduğu noktadan başlasın.
    element.style.transformOrigin = `${opensRight ? 'left' : 'right'} ${tailTop}px`;
  };

  /**
   * Balonu açar ya da içeriğini günceller.
   * `key` değişmediyse (aynı pinin konuşması yenilendiyse) animasyon tekrar oynamaz.
   */
  const open = (options: {
    key: string;
    title: (Node | string)[];
    content: Node[];
    anchor: () => AnchorRect | null;
    scroll: 'top' | 'bottom';
  }): void => {
    const isNew = element.hidden || openKey !== options.key;
    openKey = options.key;
    getAnchor = options.anchor;
    title.replaceChildren(...options.title);
    body.replaceChildren(...options.content);
    element.hidden = false;
    position();
    body.scrollTop = options.scroll === 'bottom' ? body.scrollHeight : 0;

    if (isNew) {
      element.classList.remove('is-entering');
      void element.offsetWidth; // animasyonu yeniden başlatmak için
      element.classList.add('is-entering');
    }
  };

  const close = (): void => {
    element.hidden = true;
    getAnchor = null;
    openKey = null;
  };

  return { element, closeButton, open, close, position, isOpen: () => !element.hidden };
};
