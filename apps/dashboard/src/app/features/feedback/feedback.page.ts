import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import type { ApiAssignee, ApiPin } from '@pin/shared';
import { API_URL } from '../../core/config';
import { FeedbackApi, ManualStatus } from '../../core/feedback-api';
import { errorMessage } from '../../core/http-error';
import { ProjectsStore } from '../../core/projects-store';
import { PIN_STATUS } from '../../shared/pin-status';
import { TASK_STATUS } from '../../shared/task-status';
import { timeAgo } from '../../shared/time-ago';

type Filter = 'active' | 'resolved' | 'all';

const TASK_TITLE_LENGTH = 120;

const byLatestActivity = (a: ApiPin, b: ApiPin) => b.updatedAt.localeCompare(a.updatedAt);

/** Bir projenin yorum kuyruğu (solda) ve seçilen yorumun konuşması (sağda). */
@Component({
  selector: 'app-feedback-page',
  imports: [FormsModule],
  templateUrl: './feedback.page.html',
  styleUrl: './feedback.page.scss',
})
export class FeedbackPage {
  private readonly api = inject(FeedbackApi);
  private readonly router = inject(Router);
  private readonly projects = inject(ProjectsStore).projects;

  /** Adres çubuğundan gelir: /projects/:projectId?pin=... */
  readonly projectId = input.required<string>();
  readonly pin = input<string>();

  protected readonly status = PIN_STATUS;
  protected readonly taskStatus = TASK_STATUS;
  protected readonly prLabels = { OPEN: 'Açık', MERGED: 'Birleşti, yayın bekleniyor', DEPLOYED: 'Yayında', CLOSED: 'Kapatıldı' } as const;
  protected readonly decisionLabels = { PENDING: 'Müşteri bakıyor', APPROVED: 'Onaylandı', REJECTED: 'Olmamış' } as const;

  protected changesOf(changes: Record<string, string>): { property: string; value: string }[] {
    return Object.entries(changes).map(([property, value]) => ({ property, value }));
  }
  protected readonly timeAgo = timeAgo;

  protected readonly pins = httpResource<ApiPin[]>(
    () => `${API_URL}/projects/${this.projectId()}/pins?includeResolved=true`,
  );

  /** Task atanabilecek kişiler (yönetici + projenin developer'ları). */
  protected readonly assignees = httpResource<ApiAssignee[]>(() => `${API_URL}/projects/${this.projectId()}/assignees`);

  protected readonly project = computed(() =>
    this.projects.hasValue() ? this.projects.value().find((project) => project.id === this.projectId()) : undefined,
  );

  /** Proje değişince filtre 'Açık'a döner. */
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

  /** Başka bir yoruma geçince yarım kalan cevap taslağı temizlenir. */
  protected readonly replyText = linkedSignal({ source: () => this.selected()?.id, computation: () => '' });
  protected readonly isSending = signal(false);
  protected readonly replyError = signal<string | null>(null);

  // ---------- Task formu: başka yoruma geçince kapanır ve sıfırlanır ----------
  protected readonly isTaskFormOpen = linkedSignal({ source: () => this.selected()?.id, computation: () => false });
  protected readonly taskTitle = linkedSignal({
    source: () => this.selected(),
    computation: (pin) => (pin ? this.titleOf(pin).slice(0, TASK_TITLE_LENGTH) : ''),
  });
  protected readonly taskDescription = linkedSignal({ source: () => this.selected()?.id, computation: () => '' });
  protected readonly taskAssigneeId = linkedSignal({ source: () => this.selected()?.id, computation: () => '' });
  protected readonly isSaving = signal(false);
  protected readonly actionError = linkedSignal<string | undefined, string | null>({
    source: () => this.selected()?.id,
    computation: () => null,
  });

  protected readonly filters: { value: Filter; label: string }[] = [
    { value: 'active', label: 'Açık' },
    { value: 'resolved', label: 'Çözülen' },
    { value: 'all', label: 'Tümü' },
  ];

  protected titleOf(pin: ApiPin): string {
    return pin.messages[0]?.body ?? '(boş yorum)';
  }

  protected pathOf(pageUrl: string): string {
    return new URL(pageUrl).pathname;
  }

  protected select(pin: ApiPin): void {
    void this.router.navigate([], { queryParams: { pin: pin.id }, queryParamsHandling: 'merge' });
  }

  protected sendReply(pin: ApiPin): void {
    const body = this.replyText().trim();
    if (!body) return;
    this.isSending.set(true);
    this.replyError.set(null);

    this.api.reply(pin.id, body).subscribe({
      next: (message) => {
        // Listeyi yeniden yüklemek yerine yeni mesajı yerinde ekle.
        this.pins.value.update((pins) =>
          pins?.map((item) =>
            item.id === pin.id
              ? { ...item, updatedAt: message.createdAt, messages: [...item.messages, message] }
              : item,
          ),
        );
        this.replyText.set('');
        this.isSending.set(false);
      },
      error: (error: unknown) => {
        this.replyError.set(errorMessage(error));
        this.isSending.set(false);
      },
    });
  }

  /**
   * Sunucudan dönen güncel balonu listede yerine koyar.
   * Seçimi adrese de yazar: yorum filtreden çıksa bile (örn. çözüldü) ekranda açık kalır.
   */
  private replacePin(updated: ApiPin): void {
    this.pins.value.update((pins) => pins?.map((pin) => (pin.id === updated.id ? updated : pin)));
    this.select(updated);
  }

  protected changeStatus(pin: ApiPin, status: ManualStatus): void {
    this.isSaving.set(true);
    this.actionError.set(null);
    this.api.updateStatus(pin.id, status).subscribe({
      next: (updated) => {
        this.replacePin(updated);
        this.isSaving.set(false);
      },
      error: (error: unknown) => {
        this.actionError.set(errorMessage(error));
        this.isSaving.set(false);
      },
    });
  }

  protected createTask(pin: ApiPin): void {
    const title = this.taskTitle().trim();
    if (!title) return;
    this.isSaving.set(true);
    this.actionError.set(null);
    this.api
      .createTask(pin.id, {
        title,
        description: this.taskDescription().trim() || undefined,
        assigneeId: this.taskAssigneeId() || undefined,
      })
      .subscribe({
        next: (updated) => {
          this.replacePin(updated);
          this.isTaskFormOpen.set(false);
          this.isSaving.set(false);
        },
        error: (error: unknown) => {
          this.actionError.set(errorMessage(error));
          this.isSaving.set(false);
        },
      });
  }
}
