import { ApiError } from './apiClient';

const TRAINING_API_URL = '/training-api';

type TrainingErrorResponse = {
  detail?: string;
  title?: string;
  status?: number;
};

export async function trainingApiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);

  headers.set('Accept', 'application/json');

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;

  try {
    response = await fetch(`${TRAINING_API_URL}${path}`, {
      ...options,
      headers,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw error;
    }

    throw new ApiError(
      0,
      'Не удалось подключиться к тренировочному сервису.',
      'NETWORK_ERROR',
    );
  }

  if (!response.ok) {
    const data: TrainingErrorResponse = await response
      .json()
      .catch(() => ({}));

    throw new ApiError(
      response.status,
      data.detail ??
        `Ошибка тренировочного сервиса: ${response.status}`,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}