
import { API_URL } from './apiConfig';

type ApiErrorResponse = {
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, string>;
  };
};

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

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string,
): Promise<T> {
  const headers = new Headers(options.headers);

  headers.set('Accept', 'application/json');

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (accessToken) {
    headers.set(
      'Authorization',
      `Bearer ${accessToken}`,
    );
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw error;
    }

    throw new ApiError(
      0,
      'Не удалось подключиться к серверу.',
      'NETWORK_ERROR',
    );
  }

  if (!response.ok) {
    const data: ApiErrorResponse = await response
      .json()
      .catch(() => ({}));

    throw new ApiError(
      response.status,
      data?.error?.message ??
        `Ошибка сервера: ${response.status}`,
      data?.error?.code,
      data?.error?.details,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
