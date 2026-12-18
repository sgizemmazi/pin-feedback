import { Component, computed, inject, input, type OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ApiAdminProject, ApiAdminUser } from '@pin/shared';
import { switchMap } from 'rxjs';
import { AdminApi, type ProjectForm } from '../../core/admin-api';
import { errorMessage } from '../../core/http-error';

/**
 * Proje ekleme ve düzenleme formu.
 * `project` verilmezse yeni proje açar. Kaydedince güncel projeyi `saved` ile bildirir.
 */
@Component({
  selector: 'app-project-editor',
  imports: [FormsModule],
  templateUrl: './project-editor.html',
  styleUrl: './project-editor.scss',
})
export class ProjectEditor implements OnInit {
  private readonly api = inject(AdminApi);

  readonly project = input<ApiAdminProject | null>(null);
  readonly users = input.required<ApiAdminUser[]>();
  readonly saved = output<ApiAdminProject>();
  readonly cancelled = output<void>();

  protected readonly name = signal('');
  protected readonly siteUrl = signal('');
  protected readonly githubRepo = signal('');
  protected readonly jiraProjectKey = signal('');
  protected readonly memberIds = signal<ReadonlySet<string>>(new Set());
  protected readonly isBusy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly isNew = computed(() => this.project() === null);
  /** Yöneticiler her projeyi zaten görür; listede sadece developer ve müşteriler var. */
  protected readonly developers = computed(() => this.users().filter((user) => user.role === 'DEVELOPER'));
  protected readonly clients = computed(() => this.users().filter((user) => user.role === 'CLIENT'));

  ngOnInit(): void {
    const project = this.project();
    if (!project) return;
    this.name.set(project.name);
    this.siteUrl.set(project.siteUrl);
    this.githubRepo.set(project.githubRepo ?? '');
    this.jiraProjectKey.set(project.jiraProjectKey ?? '');
    this.memberIds.set(new Set(project.members.map((member) => member.id)));
  }

  protected toggleMember(userId: string): void {
    this.memberIds.update((ids) => {
      const next = new Set(ids);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  }

  protected save(): void {
    const form: ProjectForm = {
      name: this.name().trim(),
      siteUrl: this.siteUrl().trim(),
      githubRepo: this.githubRepo().trim(),
      jiraProjectKey: this.jiraProjectKey().trim().toUpperCase(),
    };
    const existing = this.project();
    const request = existing ? this.api.updateProject(existing.id, form) : this.api.createProject(form);

    this.isBusy.set(true);
    this.error.set(null);
    request.pipe(switchMap((project) => this.api.setMembers(project.id, [...this.memberIds()]))).subscribe({
      next: (project) => {
        this.isBusy.set(false);
        this.saved.emit(project);
      },
      error: (error: unknown) => {
        this.isBusy.set(false);
        this.error.set(errorMessage(error));
      },
    });
  }
}
