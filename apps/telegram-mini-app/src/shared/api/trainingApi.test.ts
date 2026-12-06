import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearSession, initializeSession } from './authSession';
import { trainingApi } from './trainingApi';
import { confirmedWrite } from './writeConfirmation';
import { ApiError } from './apiClient';

vi.mock('./apiConfig', () => ({ API_URL: 'https://accounts.example/api/v1', TRAINING_BASE_URL: 'https://training.example' }));

const uuid = '550e8400-e29b-41d4-a716-446655440000';
const profile = { id: uuid, telegramId: 12345, displayName: 'Анна' };
const tokens = { accessToken: 'access', refreshToken: 'refresh', tokenType: 'Bearer', expiresIn: 900 };
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  clearSession();
  vi.unstubAllGlobals();
});

async function login() {
  fetchMock.mockResolvedValueOnce(Response.json({ ...tokens, user: profile }));
  fetchMock.mockResolvedValueOnce(Response.json(profile));
  await initializeSession('hash=x&user=%7B%7D');
}

describe('Training API and verified Accounts session', () => {
  it('sends the verified UUID only to Training and handles 204', async () => {
    await expect(trainingApi.activeCycle()).rejects.toMatchObject({ code: 'SESSION_REQUIRED' });
    expect(fetchMock).not.toHaveBeenCalled();
    await login();
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(trainingApi.activeCycle()).resolves.toBeUndefined();
    const [url, options] = fetchMock.mock.calls[2];
    expect(url).toBe('https://training.example/api/training-cycles/active');
    const headers = new Headers(options?.headers);
    expect(headers.get('X-User-Id')).toBe(uuid);
    expect(headers.has('Authorization')).toBe(false);
    expect(options?.redirect).toBe('error');
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({ initData: 'hash=x&user=%7B%7D' });
    expect(new Headers(fetchMock.mock.calls[1][1]?.headers).get('Authorization')).toBe('Bearer access');
  });

  it('rejects mismatched profile IDs and clears the previous session', async () => {
    await login();
    fetchMock.mockResolvedValueOnce(Response.json({ ...tokens, user: profile }));
    fetchMock.mockResolvedValueOnce(Response.json({ ...profile, id: '550e8400-e29b-41d4-a716-446655440001' }));
    await expect(initializeSession('another account')).rejects.toThrow('подтвердить аккаунт');
    await expect(trainingApi.exercises()).rejects.toMatchObject({ code: 'SESSION_REQUIRED' });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('aborts in-flight Training reads when the session is cleared', async () => {
    await login();
    fetchMock.mockImplementationOnce(async (_, options) => new Promise((_, reject) => {
      options?.signal?.addEventListener('abort', () => reject(options.signal?.reason), { once: true });
    }));
    const pending = trainingApi.exercises();
    clearSession();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('sends RPE to the workout exercise UUID and parses Spring errors', async () => {
    await login();
    fetchMock.mockResolvedValueOnce(Response.json({ detail: 'Сначала завершите тестовый блок' }, { status: 409 }));
    await expect(trainingApi.saveRpe('exercise-uuid', 8.5)).rejects.toMatchObject({ status: 409, message: 'Сначала завершите тестовый блок' });
    const [url, options] = fetchMock.mock.calls[2];
    expect(url).toBe('https://training.example/api/workout-exercises/exercise-uuid/rpe');
    expect(JSON.parse(String(options?.body))).toEqual({ rpe: 8.5 });
  });
});

it('reconciles an unknown write by reading before any retry', async () => {
  const read = vi.fn<() => Promise<boolean>>().mockResolvedValueOnce(false).mockResolvedValue(true);
  const write = vi.fn().mockRejectedValue(new ApiError(0, 'timeout', 'TIMEOUT'));
  await expect(confirmedWrite(read, write, Boolean)).resolves.toBe(true);
  await expect(confirmedWrite(read, write, Boolean)).resolves.toBe(true);
  expect(write).toHaveBeenCalledTimes(1);
  expect(read).toHaveBeenCalledTimes(3);
});
