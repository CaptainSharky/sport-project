
import { apiRequest } from './apiClient';

import type {
  AuthResponse,
  TokenPair,
  TelegramAuthRequest,
  RefreshRequest,
} from './apiTypes';

// Авторизация или регистрация через Telegram.
export function loginWithTelegram(
  initData: string,
): Promise<AuthResponse> {
  const body: TelegramAuthRequest = {
    initData,
  };

  return apiRequest<AuthResponse>(
    '/auth/telegram',
    {
      method: 'POST',
      body: JSON.stringify(body),
    },
  );
}

// Обновление пары токенов.
export function refreshSession(
  refreshToken: string,
): Promise<TokenPair> {
  const body: RefreshRequest = {
    refreshToken,
  };

  return apiRequest<TokenPair>(
    '/auth/refresh',
    {
      method: 'POST',
      body: JSON.stringify(body),
    },
  );
}

// Завершение текущей сессии.
export function logoutSession(
  accessToken: string,
  refreshToken: string,
): Promise<void> {
  const body: RefreshRequest = {
    refreshToken,
  };

  return apiRequest<void>(
    '/auth/logout',
    {
      method: 'POST',
      body: JSON.stringify(body),
    },
    accessToken,
  );
}
