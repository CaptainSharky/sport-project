import { afterEach, expect, it, vi } from 'vitest';
import { authorize, clearSession, hasSession } from './authSession';
import { getMyProfile } from './profileApi';

afterEach(() => {
  clearSession();
  vi.unstubAllGlobals();
});

it('logs in, refreshes after a 401 and retries the profile request', async () => {
  const profile = { id: '1', telegramId: 42, displayName: 'Anna', trainingProfileCompleted: false, createdAt: '2026-01-01' };
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(Response.json({ accessToken: 'old', refreshToken: 'refresh-old', tokenType: 'Bearer', expiresIn: 3600, isNewUser: false, user: { id: '1', telegramId: 42, displayName: 'Anna' } }))
    .mockResolvedValueOnce(Response.json({ error: { message: 'Expired' } }, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ accessToken: 'new', refreshToken: 'refresh-new', tokenType: 'Bearer', expiresIn: 3600 }))
    .mockResolvedValueOnce(Response.json(profile));
  vi.stubGlobal('fetch', fetchMock);

  await authorize('signed-telegram-data');
  expect(hasSession()).toBe(true);
  await expect(getMyProfile()).resolves.toEqual(profile);

  expect(fetchMock).toHaveBeenCalledTimes(4);
  const calls = fetchMock.mock.calls;
  expect(calls.map(([url]) => url)).toEqual(['/api/v1/auth/telegram', '/api/v1/users/me', '/api/v1/auth/refresh', '/api/v1/users/me']);
  expect(JSON.parse(calls[0][1].body)).toEqual({ initData: 'signed-telegram-data' });
  expect(calls[1][1].headers.get('Authorization')).toBe('Bearer old');
  expect(JSON.parse(calls[2][1].body)).toEqual({ refreshToken: 'refresh-old' });
  expect(calls[3][1].headers.get('Authorization')).toBe('Bearer new');
});
