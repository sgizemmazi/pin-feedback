import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ProjectsStore } from '../../core/projects-store';
import { Logo } from '../../shared/logo';

const ROLE_LABELS = { ADMIN: 'Yönetici', DEVELOPER: 'Developer', CLIENT: 'Müşteri' } as const;

/** Girişten sonraki iskelet: üst bar, solda projeler, sağda seçilen sayfa. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Logo],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly auth = inject(AuthService);

  protected readonly projects = inject(ProjectsStore).projects;

  protected readonly isAdmin = computed(() => this.auth.user()?.role === 'ADMIN');

  protected readonly roleLabel = computed(() => {
    const role = this.auth.user()?.role;
    return role ? ROLE_LABELS[role] : '';
  });

  protected initials(name: string): string {
    return name
      .split(/\s+/)
      .map((word) => word[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }
}
