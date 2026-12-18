import type { ApiPin, PinStatus } from '@pin/shared';
import { h } from './dom';

export const STATUS_LABELS: Record<PinStatus, string> = {
  OPEN: 'Açık',
  AI_WORKING: 'AI çalışıyor',
  PREVIEW_READY: 'Önizleme hazır',
  APPROVED: 'Onaylandı',
  PR_OPEN: 'PR açık',
  WAITING_DEPLOY: 'Yayın bekleniyor',
  TASK_CREATED: "Developer'a iletildi",
  RESOLVED: 'Çözüldü',
};

export const PIN_SIZE = 26;

/** Balonun ait olduğu elementi bulur. Selector artık eşleşmiyorsa null. */
const findAnchorElement = (pin: ApiPin): Element | null => {
  try {
    return document.querySelector(pin.selector);
  } catch {
    return null;
  }
};

/**
 * Balonun ekrandaki yeri.
 * Önce elementi bulmaya çalışır (sol üst köşesine oturur; geniş blok elementlerde bile yazının başında görünür).
 * Element yoksa kayıttaki yüzde konumuna düşer: site değişse bile balon kaybolmaz.
 */
export const screenPositionOf = (pin: ApiPin): { left: number; top: number } => {
  const element = findAnchorElement(pin);
  if (element) {
    const rect = element.getBoundingClientRect();
    return { left: rect.left - PIN_SIZE / 2, top: rect.top - PIN_SIZE / 2 };
  }
  const page = document.documentElement;
  return {
    left: pin.positionX * page.scrollWidth - window.scrollX - PIN_SIZE / 2,
    top: pin.positionY * page.scrollHeight - window.scrollY - PIN_SIZE / 2,
  };
};

export const createPinLayer = (onOpen: (pin: ApiPin) => void) => {
  const layer = h('div', { class: 'pin-layer' });
  let buttons: { pin: ApiPin; button: HTMLButtonElement }[] = [];

  const render = (pins: ApiPin[], activePinId: string | null): void => {
    buttons = pins.map((pin) => {
      const button = h(
        'button',
        {
          type: 'button',
          class: pin.id === activePinId ? 'pin is-active' : 'pin',
          'data-status': pin.status,
          'aria-label': `Yorum ${pin.number}: ${STATUS_LABELS[pin.status]}`,
        },
        h('span', {}, String(pin.number)),
      );
      button.addEventListener('click', () => onOpen(pin));
      return { pin, button };
    });
    layer.replaceChildren(...buttons.map(({ button }) => button));
    reposition();
  };

  const reposition = (): void => {
    for (const { pin, button } of buttons) {
      const { left, top } = screenPositionOf(pin);
      button.style.left = `${left}px`;
      button.style.top = `${top}px`;
    }
  };

  return { layer, render, reposition };
};
