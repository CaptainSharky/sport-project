function normalizeBaseUrl(value?: string) {
  return (value ?? '').trim().replace(/\/+$/, '');
}

export const API_URL = `${normalizeBaseUrl(
  import.meta.env.VITE_ACCOUNTS_API_URL?.trim() || import.meta.env.VITE_API_BASE_URL,
)}/api/v1`;

export const TRAINING_BASE_URL = normalizeBaseUrl(import.meta.env.VITE_TRAINING_API_URL);
