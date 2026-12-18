import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Router } from '@angular/router';
import type { ApiPin } from '@pin/shared';
import { API_URL } from '../../core/config';
import { ProjectsStore } from '../../core/projects-store';
import { PIN_STATUS } from '../../shared/pin-status';
import { timeAgo } from '../../shared/time-ago';
import { ConversationPanel } from './conversation-panel';
import { PinPreview } from './pin-preview';

type Filter = 'active' | 'resolved' | 'all';

const byLatestActivity = (a: ApiPin, b: ApiPin) => b.updatedAt.localeCompare(a.updatedAt);

/**
 * Bir projenin yorumları: solda kuyruk, ortada ekran görüntüsü, sağda konuşma.
 * Seçili yorum adreste tutulur (/projects/:projectId?pin=...), sayfa yenilense de kaybolmaz.
 */
@Component({
  selector: 'app-feedback-page',
  imports: [PinPreview, ConversationPanel],
  templateUrl: './feedback.page.html',
  styleUrl: './feedback.page.scss',
})
export class FeedbackPage {
  private readonly router = inject(Router);
  private readonly projects = inject(ProjectsStore).projects;

  readonly projectId = input.required<string>();
  readonly pin = input<string>();

  protected readonly status = PIN_STATUS;
  protected readonly timeAgo = timeAgo;

  protected readonly pins = httpResource<ApiPin[]>(
    () => `${API_URL}/projects/${this.projectId()}/pins?includeResolved=true`,
  );

  protected readonly project = computed(() =>
    this.projects.hasValue() ? this.projects.value().find((project) => project.id === this.projectId()) : undefined,
  );

  /** Proje değişince filtre "Açık"a döner. */
  protected readonly filter = linkedSignal<string, Filter>({ source: this.projectId, computation: () => 'active' });

  private readonly allPins = computed(() => (this.pins.hasValue() ? [...this.pins.value()].sort(byLatestActivity) : []));

  protected readonly counts = computed(() => {
    const resolved = this.allPins().filter((pin) => pin.status === 'RESOLVED').length;
    return { active: this.allPins().length - resolved, resolved, all: this.allPins().length };
  });

  protected readonly visiblePins = computed(() => {
    const filter = this.filter();
    if (filter === 'all') return this.allPins();
    const wantResolved = filter === 'resolved';
    return this.allPins().filter((pin) => (pin.status === 'RESOLVED') === wantResolved);
  });

  /** Adreste ?pin= varsa o, yoksa listedeki ilk yorum seçilir. */
  protected readonly selected = computed(
    () => this.allPins().find((pin) => pin.id === this.pin()) ?? this.visiblePins()[0] ?? null,
  );

  protected readonly filters: { value: Filter; label: string }[] = [
    { value: 'active', label: 'Açık' },
    { value: 'resolved', label: 'Çözülen' },
    { value: 'all', label: 'Tümü' },
  ];

  protected titleOf(pin: ApiPin): string {
    return pin.messages[0]?.body ?? '(boş yorum)';
  }

  protected siteLabel(siteUrl: string): string {
    return siteUrl.replace(/^https?:\/\//, '');
  }

  protected select(pin: ApiPin): void {
    void this.router.navigate([], { queryParams: { pin: pin.id }, queryParamsHandling: 'merge' });
  }

  /**
   * Paneldeki bir işlem balonu değiştirdi: listede yerine koy.
   * Seçimi adrese yazarız ki yorum filtreden çıksa bile (örn. çözüldü) ekranda kalsın.
   */
  protected replacePin(updated: ApiPin): void {
    this.pins.value.update((pins) => pins?.map((pin) => (pin.id === updated.id ? updated : pin)));
    this.select(updated);
  }
}
