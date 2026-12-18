import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ApiAssignee, ApiPin } from '@pin/shared';
import type { Observable } from 'rxjs';
import { API_URL } from '../../core/config';
import { FeedbackApi, ManualStatus } from '../../core/feedback-api';
import { errorMessage } from '../../core/http-error';
import { Logo } from '../../shared/logo';
import { PIN_STATUS } from '../../shared/pin-status';
import { TASK_STATUS } from '../../shared/task-status';
import { timeAgo } from '../../shared/time-ago';

type Tab = 'conversation' | 'details';

const TASK_TITLE_LENGTH = 120;

/**
 * Sağdaki panel: müşteriyle konuşma ve yorumla ilgili işlemler.
 * Sunucuya giden her değişiklikten sonra güncel balonu `pinChange` ile sayfaya bildirir.
 */
@Component({
  selector: 'app-conversation-panel',
  imports: [FormsModule, Logo],
  templateUrl: './conversation-panel.html',
  styleUrl: './conversation-panel.scss',
})
export class ConversationPanel {
  private readonly api = inject(FeedbackApi);

  readonly pin = input.required<ApiPin>();
  readonly projectId = input.required<string>();
  readonly pinChange = output<ApiPin>();

  protected readonly status = PIN_STATUS;
  protected readonly taskStatus = TASK_STATUS;
  protected readonly timeAgo = timeAgo;
  protected readonly decisionLabels = { PENDING: 'Müşteri bakıyor', APPROVED: 'Onaylandı', REJECTED: 'Olmamış' } as const;
  protected readonly prLabels = { OPEN: 'Açık', MERGED: 'Birleşti, yayın bekleniyor', DEPLOYED: 'Yayında', CLOSED: 'Kapatıldı' } as const;

  /** Task atanabilecek kişiler (yönetici + projenin developer'ları). */
  protected readonly assignees = httpResource<ApiAssignee[]>(() => `${API_URL}/projects/${this.projectId()}/assignees`);

  /** Başka yoruma geçince her şey sıfırlanır: sekme, taslak, form, hata. */
  private readonly pinId = computed(() => this.pin().id);
  protected readonly tab = linkedSignal<string, Tab>({ source: this.pinId, computation: () => 'conversation' });
  protected readonly replyText = linkedSignal({ source: this.pinId, computation: () => '' });
  protected readonly isTaskFormOpen = linkedSignal({ source: this.pinId, computation: () => false });
  protected readonly taskTitle = linkedSignal({
    source: this.pinId,
    computation: () => (this.pin().messages[0]?.body ?? '').slice(0, TASK_TITLE_LENGTH),
  });
  protected readonly taskDescription = linkedSignal({ source: this.pinId, computation: () => '' });
  protected readonly taskAssigneeId = linkedSignal({ source: this.pinId, computation: () => '' });
  protected readonly error = linkedSignal<string, string | null>({ source: this.pinId, computation: () => null });
  protected readonly isBusy = signal(false);

  protected readonly latestProposal = computed(() => this.pin().proposals.at(-1) ?? null);
  protected readonly isThinking = computed(() => this.pin().status === 'AI_WORKING');
  protected readonly detailCount = computed(
    () => this.pin().tasks.length + this.pin().pullRequests.length + this.pin().proposals.length,
  );

  protected changesOf(changes: Record<string, string>): { property: string; value: string }[] {
    return Object.entries(changes).map(([property, value]) => ({ property, value }));
  }

  /** "… > div.card-foot > button.btn" → "button.btn"; tam hali title'da görünür. */
  protected shortSelector(selector: string): string {
    return selector.split('>').at(-1)?.trim() ?? selector;
  }

  protected initialOf(name: string | undefined): string {
    return (name ?? '?').charAt(0).toUpperCase();
  }

  protected pagePath(url: string): string {
    return new URL(url).pathname;
  }

  private run<T>(request: Observable<T>, onSuccess: (value: T) => void): void {
    this.isBusy.set(true);
    this.error.set(null);
    request.subscribe({
      next: (value) => {
        onSuccess(value);
        this.isBusy.set(false);
      },
      error: (error: unknown) => {
        this.error.set(errorMessage(error));
        this.isBusy.set(false);
      },
    });
  }

  protected sendReply(): void {
    const body = this.replyText().trim();
    if (!body || this.isBusy()) return;
    const pin = this.pin();
    this.run(this.api.reply(pin.id, body), (message) => {
      this.pinChange.emit({ ...pin, updatedAt: message.createdAt, messages: [...pin.messages, message] });
      this.replyText.set('');
    });
  }

  protected changeStatus(status: ManualStatus): void {
    this.run(this.api.updateStatus(this.pin().id, status), (updated) => this.pinChange.emit(updated));
  }

  protected createTask(): void {
    const title = this.taskTitle().trim();
    if (!title) return;
    const task = {
      title,
      description: this.taskDescription().trim() || undefined,
      assigneeId: this.taskAssigneeId() || undefined,
    };
    this.run(this.api.createTask(this.pin().id, task), (updated) => {
      this.pinChange.emit(updated);
      this.isTaskFormOpen.set(false);
      this.tab.set('details');
    });
  }
}
