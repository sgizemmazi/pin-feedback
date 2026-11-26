import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import type { SessionUser } from '@pin/shared';
import { map, Observable, tap } from 'rxjs';
import { API_URL } from './config';

type Session = { accessToken: string; user: SessionUser };

const STORAGE_KEY = 'patchwork.session';

const readStoredSession = (): Session | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
};

/**
 * Oturumun tek sahibi.
 * Kim giriş yaptı, token'ı ne? Uygulamanın geri kalanı bunu buradan okur.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly session = signal<Session | null>(readStoredSession());

  readonly user = computed(() => this.session()?.user ?? null);
  readonly token = computed(() => this.session()?.accessToken ?? null);
  readonly isLoggedIn = computed(() => this.session() !== null);

  login(email: string, password: string): Observable<void> {
    return this.http.post<Session>(`${API_URL}/auth/login`, { email, password }).pipe(
      tap((session) => {
        // Müşteriler dashboard'u değil, eklentiyi kullanır.
        if (session.user.role === 'CLIENT') throw new Error('CLIENT_NOT_ALLOWED');
        localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
        this.session.set(session);
      }),
      map(() => undefined),
    );
  }

  logout(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.session.set(null);
    void this.router.navigate(['/login']);
  }
}
