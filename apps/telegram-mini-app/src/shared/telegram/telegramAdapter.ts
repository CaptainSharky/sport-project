export interface TelegramWebApp {
  initData: string;
  ready(): void;
  expand(): void;
  openInvoice?(url: string, callback: (status: 'paid' | 'cancelled' | 'failed' | 'pending') => void): void;
}

interface TelegramWindow extends Window {
  Telegram?: {
    WebApp?: TelegramWebApp;
  };
}

export function createTelegramAdapter(
  webApp?: TelegramWebApp
) {
  return {
    prepareScreen(): void {
      if (webApp) {
        webApp.ready();
        webApp.expand();
      }
    },

    hasLaunchData(): boolean {
      return Boolean(webApp?.initData);
    },

    getInitData(): string {
      return webApp?.initData ?? '';
    },
    openInvoice(url: string): Promise<'paid' | 'cancelled' | 'failed' | 'pending'> {
      if (!webApp?.openInvoice) return Promise.reject(new Error('Оплата доступна только в Telegram.'));
      return new Promise((resolve) => webApp.openInvoice!(url, resolve));
    },
  };
}

export function getTelegramAdapter() {
  const telegramWindow = window as TelegramWindow;

  return createTelegramAdapter(
    telegramWindow.Telegram?.WebApp
  );
}
