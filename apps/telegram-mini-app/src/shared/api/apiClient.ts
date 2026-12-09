import { API_URL } from './apiConfig';

interface ErrorBody {
  error?: { code?: string; message?: string; details?: Record<string, string> };
  detail?: string;
  title?: string;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
    public readonly details?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const timeout = AbortSignal.timeout(30_000);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
  try {
    const response = await fetch(url, { ...options, headers, signal, redirect: 'error' });
    if (!response.ok) {
      let body: ErrorBody | null = null;
      try {
        body = await response.json();
      } catch (error) {
        if (signal.aborted) throw error;
      }
      throw new ApiError(
        response.status,
        body?.error?.message ?? body?.detail ?? body?.title ?? `Ошибка сервера: ${response.status}`,
        body?.error?.code,
        body?.error?.details,
      );
    }
    if (response.status === 204) return undefined as T;
    return await response.json() as T;
  } catch (error) {
    if (error instanceof ApiError || options.signal?.aborted) throw error;
    if (timeout.aborted) throw new ApiError(0, 'Сервер не ответил вовремя.', 'TIMEOUT');
    if (error instanceof Error && error.name === 'AbortError') throw error;
    if (error instanceof SyntaxError) throw new ApiError(0, 'Получен некорректный ответ сервера.', 'INVALID_RESPONSE');
    throw new ApiError(0, 'Не удалось подключиться к серверу.', 'NETWORK_ERROR');
  }
}

export function apiRequest<T>(path: string, options: RequestInit = {}, accessToken?: string) {
  const headers = new Headers(options.headers);
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  return requestJson<T>(`${API_URL}${path}`, { ...options, headers });
}
