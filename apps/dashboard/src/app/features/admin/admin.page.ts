import { httpResource } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ApiAdminProject, ApiAdminUser, Role } from '@pin/shared';
import { AdminApi } from '../../core/admin-api';
import { API_URL } from '../../core/config';
import { errorMessage } from '../../core/http-error';
import { ProjectsStore } from '../../core/projects-store';
import { ProjectEditor } from './project-editor';

type Tab = 'projects' | 'users';

/** Projede hangi form açık: yeni proje mi, bir projenin düzenlemesi mi? */
type Editing = { kind: 'new' } | { kind: 'edit'; projectId: string } | null;

export const ROLE_LABELS: Record<Role, string> = { ADMIN: 'Yönetici', DEVELOPER: 'Developer', CLIENT: 'Müşteri' };

/** Okunması kolay, rastgele ilk şifre: karışan harfler (0/O, 1/l) yok. */
const generatePassword = (): string => {
  const alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint32Array(12));
  return Array.from(bytes, (value) => alphabet[value % alphabet.length]).join('');
};

/** Yönetim: projeler (site, GitHub, Jira, üyeler) ve firmadaki kişiler. Sadece yöneticiler görür. */
@Component({
  selector: 'app-admin-page',
  imports: [FormsModule, ProjectEditor],
  templateUrl: './admin.page.html',
  styleUrl: './admin.page.scss',
})
export class AdminPage {
  private readonly api = inject(AdminApi);
  private readonly sidebarProjects = inject(ProjectsStore).projects;

  protected readonly projects = httpResource<ApiAdminProject[]>(() => `${API_URL}/projects/admin`);
  protected readonly users = httpResource<ApiAdminUser[]>(() => `${API_URL}/users`);
  protected readonly roleLabels = ROLE_LABELS;

  protected readonly tab = signal<Tab>('projects');
  protected readonly editing = signal<Editing>(null);

  protected readonly userList = computed(() => (this.users.hasValue() ? this.users.value() : []));
  protected readonly projectCount = computed(() => (this.projects.hasValue() ? this.projects.value().length : 0));

  // Yeni kişi formu
  protected readonly isUserFormOpen = signal(false);
  protected readonly userName = signal('');
  protected readonly userEmail = signal('');
  protected readonly userRole = signal<Role>('DEVELOPER');
  protected readonly userPassword = signal('');
  protected readonly userError = signal<string | null>(null);
  protected readonly isSavingUser = signal(false);
  /** Yeni eklenen kişinin bilgisi bir kez gösterilir; yönetici kişiye iletir. */
  protected readonly createdUser = signal<{ name: string; email: string; password: string } | null>(null);

  protected isEditing(projectId: string): boolean {
    const editing = this.editing();
    return editing?.kind === 'edit' && editing.projectId === projectId;
  }

  protected siteLabel(url: string): string {
    return url.replace(/^https?:\/\//, '');
  }

  protected initials(name: string): string {
    return name
      .split(/\s+/)
      .map((word) => word[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  protected onProjectSaved(saved: ApiAdminProject): void {
    this.projects.value.update((projects) => {
      const list = projects ?? [];
      const exists = list.some((project) => project.id === saved.id);
      const next = exists ? list.map((project) => (project.id === saved.id ? saved : project)) : [...list, saved];
      return next.sort((a, b) => a.name.localeCompare(b.name, 'tr'));
    });
    this.editing.set(null);
    // Kenar çubuğundaki proje listesi ve kişilerin üye olduğu projeler de değişti.
    this.sidebarProjects.reload();
    this.users.reload();
  }

  protected openUserForm(): void {
    this.userName.set('');
    this.userEmail.set('');
    this.userRole.set('DEVELOPER');
    this.userPassword.set(generatePassword());
    this.userError.set(null);
    this.createdUser.set(null);
    this.isUserFormOpen.set(true);
  }

  protected regeneratePassword(): void {
    this.userPassword.set(generatePassword());
  }

  protected saveUser(): void {
    const form = {
      name: this.userName().trim(),
      email: this.userEmail().trim(),
      role: this.userRole(),
      password: this.userPassword(),
    };
    this.isSavingUser.set(true);
    this.userError.set(null);
    this.api.createUser(form).subscribe({
      next: (user) => {
        this.isSavingUser.set(false);
        this.isUserFormOpen.set(false);
        this.createdUser.set({ name: user.name, email: user.email, password: form.password });
        this.users.value.update((users) =>
          [...(users ?? []), user].sort((a, b) => a.name.localeCompare(b.name, 'tr')),
        );
      },
      error: (error: unknown) => {
        this.isSavingUser.set(false);
        this.userError.set(errorMessage(error));
      },
    });
  }
}
