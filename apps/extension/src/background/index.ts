import type { ApiResult } from '@pin/shared';
import type { ApiRequest } from '../lib/api';
import { API_URL } from '../lib/config';

const NETWORK_ERROR = 'Sunucuya ulaşılamadı. API çalışıyor mu? (npm run dev:api)';

/** NestJS hata mesajı bazen dizi olur (form doğrulama). Tek metne çevir. */
const messageOf = (data: unknown): string => {
  const message = (data as { message?: unknown } | null)?.message;
  if (Array.isArray(message)) return message.join(' ');
  return typeof message === 'string' ? message : 'Bir hata oluştu.';
};

const callApi = async ({ path, method = 'GET', body }: ApiRequest): Promise<ApiResult<unknown>> => {
  const { token } = (await chrome.storage.local.get(['token'])) as { token?: string };
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data: unknown = await response.json().catch(() => null);

    // Token süresi dolduysa oturumu kapat; kullanıcı popup'tan tekrar giriş yapar.
    if (response.status === 401 && token) await chrome.storage.local.remove(['token', 'user']);

    return response.ok ? { ok: true, data } : { ok: false, status: response.status, message: messageOf(data) };
  } catch {
    return { ok: false, status: 0, message: NETWORK_ERROR };
  }
};

type CaptureRequest = { type: 'pf:capture' };

/** Görünen sekmenin ekran görüntüsü. Kullanıcı eklenti simgesine tıkladığı için (activeTab) izin var. */
const captureTab = async (windowId: number | undefined): Promise<string | null> => {
  try {
    return await chrome.tabs.captureVisibleTab(windowId ?? chrome.windows.WINDOW_ID_CURRENT, { format: 'jpeg', quality: 80 });
  } catch {
    return null; // izin yoksa yorum ekran görüntüsüz kaydedilir
  }
};

chrome.runtime.onMessage.addListener((message: ApiRequest | CaptureRequest, sender, sendResponse) => {
  if (message?.type === 'pf:capture') {
    captureTab(sender.tab?.windowId).then(sendResponse);
    return true;
  }
  if (message?.type !== 'pf:api') return false;
  callApi(message).then(sendResponse);
  return true; // cevap asenkron gelecek
});
