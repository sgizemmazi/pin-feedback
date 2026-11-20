import type { ApiResult } from '@pin/shared';

export type ApiRequest = {
  type: 'pf:api';
  path: string;
  method?: 'GET' | 'POST';
  body?: unknown;
};

/**
 * Popup ve sayfa katmanı API'ye doğrudan gitmez; isteği arka plan script'ine iletir.
 * Neden: arka plan eklentinin kendi adresinden çalışır, sitenin güvenlik kuralları (CORS) ona takılmaz
 * ve token tek bir yerde kalır.
 */
export const api = <T>(path: string, method: ApiRequest['method'] = 'GET', body?: unknown): Promise<ApiResult<T>> =>
  chrome.runtime.sendMessage<ApiRequest, ApiResult<T>>({ type: 'pf:api', path, method, body });
