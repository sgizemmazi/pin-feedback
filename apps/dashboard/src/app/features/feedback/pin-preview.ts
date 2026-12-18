import { httpResource } from '@angular/common/http';
import { Component, computed, input } from '@angular/core';
import type { ApiPin, ApiScreenshot } from '@pin/shared';
import { API_URL } from '../../core/config';
import { PIN_STATUS } from '../../shared/pin-status';

/**
 * Yorumun yapıldığı anki ekran görüntüsü ve üzerinde seçilen element.
 * Görüntü listede gelmez (büyük); yorum seçilince ayrıca yüklenir.
 */
@Component({
  selector: 'app-pin-preview',
  templateUrl: './pin-preview.html',
  styleUrl: './pin-preview.scss',
})
export class PinPreview {
  readonly pin = input.required<ApiPin>();

  protected readonly status = PIN_STATUS;
  protected readonly screenshot = httpResource<ApiScreenshot>(() => `${API_URL}/pins/${this.pin().id}/screenshot`);

  protected readonly image = computed(() => {
    const value = this.screenshot.hasValue() ? this.screenshot.value() : null;
    return value?.dataUrl && value.meta ? { src: value.dataUrl, meta: value.meta } : null;
  });

  /** Element kutusu, görüntüye göre yüzde olarak: ekran boyu ne olursa olsun doğru yere oturur. */
  protected readonly box = computed(() => {
    const meta = this.image()?.meta;
    if (!meta) return null;
    const { rect, viewport } = meta;
    const percent = (value: number, total: number) => `${(value / total) * 100}%`;
    return {
      left: percent(rect.x, viewport.width),
      top: percent(rect.y, viewport.height),
      width: percent(rect.width, viewport.width),
      height: percent(rect.height, viewport.height),
      labelBelow: rect.y < 32,
    };
  });

  protected readonly viewportLabel = computed(() => {
    const viewport = this.image()?.meta.viewport;
    if (!viewport) return null;
    const kind = viewport.width >= 1024 ? 'Masaüstü' : viewport.width >= 640 ? 'Tablet' : 'Mobil';
    return `${viewport.width} × ${viewport.height} · ${kind}`;
  });

  protected readonly pagePath = computed(() => new URL(this.pin().pageUrl).pathname);

  /** Uzun selector zincirinin son halkası etikette daha okunur: "… > button.btn" → "button.btn" */
  protected readonly shortSelector = computed(() => this.pin().selector.split('>').at(-1)?.trim() ?? this.pin().selector);
}
