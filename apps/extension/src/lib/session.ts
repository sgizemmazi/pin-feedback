import type { SessionUser } from '@pin/shared';
import { api } from './api';

type StoredSession = { token?: string; user?: SessionUser };
type LoginResponse = { accessToken: string; user: SessionUser };

export const getSessionUser = async (): Promise<SessionUser | null> => {
  const { user } = (await chrome.storage.local.get(['user'])) as StoredSession;
  return user ?? null;
};

/** Başarılıysa null, değilse hata mesajı döner. */
export const login = async (email: string, password: string): Promise<string | null> => {
  const result = await api<LoginResponse>('/auth/login', 'POST', { email, password });
  if (!result.ok) return result.message;
  await chrome.storage.local.set({ token: result.data.accessToken, user: result.data.user });
  return null;
};

export const logout = (): Promise<void> => chrome.storage.local.remove(['token', 'user']);
