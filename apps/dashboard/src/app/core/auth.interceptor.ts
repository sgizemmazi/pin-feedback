import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { API_URL } from './config';

/**
 * Her API isteğine giriş kartını (token) ekler.
 * API "kartın geçersiz" (401) derse oturumu kapatıp giriş ekranına döner.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  const isApiRequest = request.url.startsWith(API_URL);
  const withToken =
    token && isApiRequest ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request;

  return next(withToken).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && token) auth.logout();
      return throwError(() => error);
    }),
  );
};
