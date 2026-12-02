
import {
  loginWithTelegram,
  refreshSession,
  logoutSession,
} from './authApi';

import {
  apiRequest,
  ApiError,
} from './apiClient';

import type {
  AuthResponse,
  TokenPair,
} from './apiTypes';

// Токены хранятся только в памяти приложения.
let tokens: TokenPair | null = null;

let expiresAt = 0;

let refreshPromise: Promise<TokenPair> | null = null;

let loginPromise: Promise<AuthResponse> | null = null;

// Сохранение токенов.
function saveTokens(value: TokenPair) {
  tokens = value;

  expiresAt =
    Date.now() + value.expiresIn * 1000;
}

// Очистка текущей сессии.
export function clearSession() {
  tokens = null;
  expiresAt = 0;
}

// Проверка наличия сессии.
export function hasSession(): boolean {
  return tokens !== null;
}

// Авторизация через Telegram.
export async function authorize(
  initData: string,
): Promise<AuthResponse> {
  if (!initData.trim()) {
    throw new Error(
      'Не удалось получить данные авторизации Telegram.',
    );
  }

  if (!loginPromise) {
    loginPromise = loginWithTelegram(initData)
      .then((response) => {
        saveTokens(response);
        return response;
      })
      .finally(() => {
        loginPromise = null;
      });
  }

  return loginPromise;
}

// Обновление токенов.
async function refreshTokens(): Promise<TokenPair> {
  if (!tokens) {
    throw new Error(
      'Пользователь не авторизован.',
    );
  }

  if (!refreshPromise) {
    refreshPromise = refreshSession(
      tokens.refreshToken,
    )
      .then((response) => {
        saveTokens(response);
        return response;
      })
      .catch((error) => {
        clearSession();
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

// Получение действующего access-токена.
export async function getAccessToken(): Promise<string> {
  if (!tokens) {
    throw new Error(
      'Пользователь не авторизован.',
    );
  }

  // Обновляем токен за 30 секунд до истечения.
  if (Date.now() >= expiresAt - 30_000) {
    const updatedTokens = await refreshTokens();

    return updatedTokens.accessToken;
  }

  return tokens.accessToken;
}

// Запрос к API с авторизацией.
export async function authorizedRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const accessToken = await getAccessToken();

  try {
    return await apiRequest<T>(
      path,
      options,
      accessToken,
    );
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 401
    ) {
      const updatedTokens =
        tokens && tokens.accessToken !== accessToken
          ? tokens
          : await refreshTokens();

      return apiRequest<T>(
        path,
        options,
        updatedTokens.accessToken,
      );
    }

    throw error;
  }
}

// Выход из аккаунта.
export async function signOut(): Promise<void> {
  try {
    if (tokens) {
      const accessToken = await getAccessToken();

      if (tokens) {
        await logoutSession(
          accessToken,
          tokens.refreshToken,
        );
      }
    }
  } finally {
    clearSession();
  }
}
