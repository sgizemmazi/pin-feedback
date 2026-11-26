import { HttpErrorResponse } from '@angular/common/http';

/** API'nin hata cevabından kullanıcıya gösterilecek tek bir cümle çıkarır. */
export const errorMessage = (error: unknown): string => {
  if (!(error instanceof HttpErrorResponse)) return 'Beklenmeyen bir hata oluştu.';
  if (error.status === 0) return 'Sunucuya ulaşılamadı. API çalışıyor mu? (npm run dev:api)';
  const message = (error.error as { message?: unknown } | null)?.message;
  if (Array.isArray(message)) return message.join(' ');
  return typeof message === 'string' ? message : 'Bir hata oluştu.';
};
