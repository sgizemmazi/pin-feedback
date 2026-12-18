import { httpResource } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ApiMyTask, TaskStatus } from '@pin/shared';
import { AdminApi } from '../../core/admin-api';
import { API_URL } from '../../core/config';
import { errorMessage } from '../../core/http-error';
import { TASK_STATUS } from '../../shared/task-status';
import { timeAgo } from '../../shared/time-ago';

type Group = { status: TaskStatus; label: string; tasks: ApiMyTask[] };

const GROUP_ORDER: TaskStatus[] = ['IN_PROGRESS', 'TODO', 'DONE'];

/** Giriş yapan kişiye atanmış task'lar, duruma göre gruplu. */
@Component({
  selector: 'app-my-tasks-page',
  imports: [RouterLink],
  templateUrl: './my-tasks.page.html',
  styleUrl: './my-tasks.page.scss',
})
export class MyTasksPage {
  private readonly api = inject(AdminApi);

  protected readonly tasks = httpResource<ApiMyTask[]>(() => `${API_URL}/tasks/mine`);
  protected readonly statuses = GROUP_ORDER.map((status) => ({ value: status, label: TASK_STATUS[status] }));
  protected readonly timeAgo = timeAgo;
  protected readonly busyId = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  /** Bitenler varsayılan olarak gizli: liste kısa kalsın. */
  protected readonly showDone = signal(false);

  protected readonly groups = computed<Group[]>(() => {
    const tasks = this.tasks.hasValue() ? this.tasks.value() : [];
    return GROUP_ORDER.filter((status) => status !== 'DONE' || this.showDone()).map((status) => ({
      status,
      label: TASK_STATUS[status],
      tasks: tasks.filter((task) => task.status === status),
    }));
  });

  protected readonly openCount = computed(() =>
    this.tasks.hasValue() ? this.tasks.value().filter((task) => task.status !== 'DONE').length : 0,
  );
  protected readonly doneCount = computed(() =>
    this.tasks.hasValue() ? this.tasks.value().filter((task) => task.status === 'DONE').length : 0,
  );

  protected changeStatus(task: ApiMyTask, status: TaskStatus): void {
    if (status === task.status) return;
    this.busyId.set(task.id);
    this.error.set(null);
    this.api.updateTaskStatus(task.id, status).subscribe({
      next: (updated) => {
        this.tasks.value.update((tasks) => tasks?.map((item) => (item.id === updated.id ? updated : item)));
        this.busyId.set(null);
      },
      error: (error: unknown) => {
        this.error.set(errorMessage(error));
        this.busyId.set(null);
      },
    });
  }

  protected statusOf(event: Event): TaskStatus {
    return (event.target as HTMLSelectElement).value as TaskStatus;
  }
}
