const MAX_WIDTH = 1600;
const JPEG_QUALITY = 0.72;

export type Screenshot = {
  dataUrl: string;
  meta: {
    rect: { x: number; y: number; width: number; height: number };
    viewport: { width: number; height: number };
  };
};

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

/** Retina ekranlarda görüntü çok büyük olur; genişliği 1600 px'e indirip yeniden sıkıştırırız. */
const shrink = async (dataUrl: string): Promise<string> => {
  const image = await loadImage(dataUrl);
  const scale = Math.min(1, MAX_WIDTH / image.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
};

/**
 * Yorum anındaki görünümü yakalar (madde 10: ekran görüntüsü).
 * Çekim sırasında kendi katmanımızı gizleriz ki görüntüde balonlar ve panel olmasın.
 */
export const captureScreenshot = async (host: HTMLElement, element: Element): Promise<Screenshot | null> => {
  const rect = element.getBoundingClientRect();
  host.style.visibility = 'hidden';
  await nextFrame();
  await nextFrame();
  let raw: string | null = null;
  try {
    raw = await chrome.runtime.sendMessage<{ type: string }, string | null>({ type: 'pf:capture' });
  } finally {
    host.style.visibility = '';
  }
  if (!raw) return null;
  return {
    dataUrl: await shrink(raw),
    meta: {
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      viewport: { width: window.innerWidth, height: window.innerHeight },
    },
  };
};
