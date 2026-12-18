import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Giriş yapmamış kişiyi giriş ekranına gönderir. */
export const authGuard: CanActivateFn = () =>
  inject(AuthService).isLoggedIn() || inject(Router).createUrlTree(['/login']);

/** Zaten giriş yapmış kişi giriş ekranını görmez. */
export const guestGuard: CanActivateFn = () =>
  !inject(AuthService).isLoggedIn() || inject(Router).createUrlTree(['/']);

/** Yönetim ekranı sadece yöneticiler için. */
export const adminGuard: CanActivateFn = () =>
  inject(AuthService).user()?.role === 'ADMIN' || inject(Router).createUrlTree(['/']);
