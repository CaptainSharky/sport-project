import { ApiError } from './apiClient';

export function needsConfirmation(error: unknown) {
  return error instanceof ApiError && (error.status === 0 || error.status === 409 || error.status >= 500);
}

export async function confirmedWrite<T>(
  read: () => Promise<T>,
  write: () => Promise<unknown>,
  matches: (data: T) => boolean,
): Promise<T> {
  // Read before a user retry, including when a previous write's response was lost.
  const before = await read();
  if (matches(before)) return before;

  let failure: unknown;
  try {
    await write();
  } catch (error) {
    if (!needsConfirmation(error)) throw error;
    failure = error;
  }

  let after: T;
  try {
    after = await read();
  } catch {
    throw new Error('Не удалось проверить сохранение. Проверь соединение и попробуй снова.');
  }
  if (matches(after)) return after;
  throw failure ?? new Error('Сервер пока не подтвердил сохранение. Попробуй снова.');
}
