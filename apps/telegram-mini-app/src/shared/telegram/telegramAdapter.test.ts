import { describe, expect, it, vi } from 'vitest';
import { createTelegramAdapter } from './telegramAdapter';

describe('Telegram adapter', () => {
  it('prepares the screen through the SDK', () => {
    const app = { initData: 'signed-data', ready: vi.fn(), expand: vi.fn() };
    createTelegramAdapter(app).prepareScreen();
    expect(app.ready).toHaveBeenCalledOnce();
    expect(app.expand).toHaveBeenCalledOnce();
    expect(app.ready.mock.invocationCallOrder[0]).toBeLessThan(app.expand.mock.invocationCallOrder[0]);
  });

  it('returns launch data when supplied', () => {
    const adapter = createTelegramAdapter({ initData: 'signed-data', ready: vi.fn(), expand: vi.fn() });
    expect(adapter.hasLaunchData()).toBe(true);
    expect(adapter.getInitData()).toBe('signed-data');
  });

  it('works outside Telegram', () => {
    const adapter = createTelegramAdapter();
    expect(() => adapter.prepareScreen()).not.toThrow();
    expect(adapter.hasLaunchData()).toBe(false);
    expect(adapter.getInitData()).toBe('');
  });

  it('treats empty launch data as absent', () => {
    const adapter = createTelegramAdapter({ initData: '', ready: vi.fn(), expand: vi.fn() });
    expect(adapter.hasLaunchData()).toBe(false);
  });
});
