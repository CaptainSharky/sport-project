
import { useEffect, useState } from 'react';

import {
  authorize,
  hasSession,
} from '../../../shared/api/authSession';

import {
  getMyProfile,
} from '../../../shared/api/profileApi';

import {
  getTelegramAdapter,
} from '../../../shared/telegram/telegramAdapter';

import type {
  MyProfile,
} from '../../../shared/api/apiTypes';

export function useProfile() {
  const [profile, setProfile] =
    useState<MyProfile | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [isDemoMode, setIsDemoMode] =
    useState(false);

  useEffect(() => {
    let isActive = true;

    async function loadProfile() {
      setIsLoading(true);
      setError(null);

      try {
        const telegram = getTelegramAdapter();
        const initData = telegram.getInitData();

        // Демонстрационный режим в браузере.
        if (!initData) {
          if (isActive) {
            setIsDemoMode(true);
          }

          return;
        }

        if (isActive) {
          setIsDemoMode(false);
        }

        // Авторизация, если сессии ещё нет.
        if (!hasSession()) {
          await authorize(initData);
        }

        // Получение данных пользователя.
        const data = await getMyProfile();

        if (isActive) {
          setProfile(data);
        }
      } catch (err) {
        if (isActive) {
          setError(
            err instanceof Error
              ? err.message
              : 'Не удалось загрузить профиль.',
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void loadProfile();

    return () => {
      isActive = false;
    };
  }, []);

  return {
    profile,
    isLoading,
    error,
    isDemoMode,
  };
}
