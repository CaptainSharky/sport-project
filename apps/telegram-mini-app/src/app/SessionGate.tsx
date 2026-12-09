import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

import { Box, Typography } from '@mui/material';

import {
  initializeSession,
  subscribeToSessionEnd,
} from '../shared/api/authSession';

import type { MyProfile } from '../shared/api/apiTypes';

import { errorMessage } from '../shared/api/useApiResource';
import { getTelegramAdapter } from '../shared/telegram/telegramAdapter';
import { AppHeader } from '../shared/ui/AppHeader';
import { RequestStatus } from '../shared/ui/RequestStatus';
import { useLocation } from 'react-router-dom';

const SessionContext = createContext<MyProfile | null>(null);

export function useOptionalAccountProfile() {
  return useContext(SessionContext);
}

export function useAccountProfile() {
  const profile = useContext(SessionContext);

  if (!profile) {
    throw new Error('Профиль ещё не загружен.');
  }

  return profile;
}

export function SessionGate({
  children,
}: {
  children: ReactNode;
}) {
  const { pathname } = useLocation();

  const publicMarketplace =
    pathname === '/marketplace' ||
    /^\/marketplace\/(courses|watch)\/[^/]+$/.test(pathname);

  const [session, setSession] = useState<{
    initData: string;
    profile: MyProfile;
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  const initData = getTelegramAdapter().getInitData();

  // Локальный режим проверки тренировочного сервиса.
  const localTraining =
    import.meta.env.DEV &&
    import.meta.env.MODE === 'training-local' &&
    !initData;

  useEffect(() => {
    if (localTraining) {
      setSession(null);
      setLoading(false);
      setError('Открой Mini App через Telegram.');
      return;
    }

    let mounted = true;

    const unsubscribe = subscribeToSessionEnd(() => {
      if (!mounted) return;

      setSession(null);
      setError(
        'Сессия завершилась. Войди через Telegram ещё раз.',
      );
    });

    setLoading(true);
    setError('');
    setSession(null);

    void initializeSession(initData)
      .then((user) => {
        if (mounted) {
          setSession({
            initData,
            profile: user,
          });
        }
      })
      .catch((error) => {
        if (mounted) {
          setError(errorMessage(error));
        }
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [attempt, initData, localTraining]);

  if (session?.initData === initData) {
    return (
      <SessionContext.Provider
        key={session.profile.id}
        value={session.profile}
      >
        {children}
      </SessionContext.Provider>
    );
  }

  // Доступ к тренировкам через локальный прокси.
  if (
    localTraining &&
    !pathname.startsWith('/marketplace')
  ) {
    return (
      <SessionContext.Provider value={null}>
        {children}
      </SessionContext.Provider>
    );
  }

  // Публичные страницы маркетплейса.
  if (!loading && publicMarketplace) {
    return (
      <SessionContext.Provider value={null}>
        {children}
      </SessionContext.Provider>
    );
  }

  return (
    <Box
      sx={{
        maxWidth: 520,
        mx: 'auto',
        px: 2,
        pt: 'max(12px, env(safe-area-inset-top))',
      }}
    >
      <AppHeader />

      <Typography
        component="h1"
        sx={{
          mt: 2,
          mb: 1.5,
          fontSize: 24,
          fontWeight: 700,
        }}
      >
        Вход в SMART STRENGTH
      </Typography>

      <RequestStatus
        loading={loading}
        error={error}
        retry={
          initData
            ? () => setAttempt((value) => value + 1)
            : undefined
        }
      />
    </Box>
  );
}