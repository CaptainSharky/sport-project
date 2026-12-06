import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest } from './apiClient';

vi.mock('./apiConfig', () => ({ API_URL: '/api/v1' }));

afterEach(() => vi.unstubAllGlobals());

describe('API client', () => {
  it('sends JSON and an access token and returns the response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true })));
    vi.stubGlobal('fetch', fetchMock);
    await expect(apiRequest('/example', { method: 'POST', body: '{}' }, 'token')).resolves.toEqual({ ok: true });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/example');
    expect(options.headers.get('Accept')).toBe('application/json');
    expect(options.headers.get('Content-Type')).toBe('application/json');
    expect(options.headers.get('Authorization')).toBe('Bearer token');
  });

  it('returns no value for a 204 response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    await expect(apiRequest('/example')).resolves.toBeUndefined();
  });

  it('exposes structured server errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { code: 'INVALID', message: 'Bad input', details: { name: 'Required' } } }), { status: 400 })));
    await expect(apiRequest('/example')).rejects.toMatchObject({ name: 'ApiError', status: 400, message: 'Bad input', code: 'INVALID', details: { name: 'Required' } });
  });

  it('converts network failures into API errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('network failed')));
    await expect(apiRequest('/example')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });

  it('preserves abort errors', async () => {
    const error = new DOMException('Aborted', 'AbortError');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(error));
    await expect(apiRequest('/example')).rejects.toBe(error);
    expect(error).not.toBeInstanceOf(ApiError);
  });
});
