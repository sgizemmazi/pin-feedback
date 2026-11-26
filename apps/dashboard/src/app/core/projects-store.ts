import { httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { ApiProject } from '@pin/shared';
import { AuthService } from './auth.service';
import { API_URL } from './config';

/**
 * Proje listesi tek yerden yüklenir; kenar çubuğu ve sayfalar aynı veriyi paylaşır.
 * Rol kuralını API uygular: developer sadece kendi projelerini alır.
 *
 * Liste giriş yapan kişiye bağlıdır: çıkış yapınca boşalır,
 * başka biri giriş yapınca onun listesi yeniden yüklenir.
 */
@Injectable({ providedIn: 'root' })
export class ProjectsStore {
  private readonly auth = inject(AuthService);

  readonly projects = httpResource<ApiProject[]>(() => (this.auth.user() ? `${API_URL}/projects` : undefined));
}
