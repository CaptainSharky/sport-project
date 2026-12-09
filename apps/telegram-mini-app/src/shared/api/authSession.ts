import { loginWithTelegram, refreshSession, logoutSession } from './authApi';
import { apiRequest, ApiError } from './apiClient';
import type { AuthResponse, MyProfile, TokenPair } from './apiTypes';

const uuidFormat = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
const listeners = new Set<() => void>();
let lifetime = new AbortController();
let tokens: TokenPair | null = null;
let expiresAt = 0;
let loginUserId: string | null = null;
let verifiedUserId: string | null = null;
let login: { initData: string; promise: Promise<AuthResponse> } | null = null;
let refresh: Promise<TokenPair> | null = null;
let initialization: { initData: string; promise: Promise<MyProfile> } | null = null;

function saveTokens(value: TokenPair) {
  tokens = value;
  expiresAt = Date.now() + value.expiresIn * 1000;
}

export function subscribeToSessionEnd(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function clearSession() {
  lifetime.abort();
  lifetime = new AbortController();
  tokens = null;
  expiresAt = 0;
  loginUserId = null;
  verifiedUserId = null;
  login = null;
  refresh = null;
  initialization = null;
  listeners.forEach(listener => listener());
}

export function getVerifiedSession() {
  if (!verifiedUserId || !tokens) {
    throw new ApiError(401, 'Сначала войди через Telegram.', 'SESSION_REQUIRED');
  }
  return { userId: verifiedUserId, signal: lifetime.signal };
}

export function hasSession() {
  return tokens !== null;
}

export async function authorize(initData: string): Promise<AuthResponse> {
  if (!initData.trim()) throw new Error('Открой Mini App через Telegram.');
  if (login?.initData === initData) return login.promise;
  if (login || tokens) clearSession();

  const signal = lifetime.signal;
  const promise = loginWithTelegram(initData).then(response => {
    signal.throwIfAborted();
    saveTokens(response);
    loginUserId = response.user.id;
    return response;
  }).finally(() => {
    if (login?.promise === promise) login = null;
  });
  login = { initData, promise };
  return promise;
}

// A Training client session exists only after both Accounts responses agree.
export function initializeSession(initData: string): Promise<MyProfile> {
  if (initialization?.initData === initData) return initialization.promise;
  const authorization = authorize(initData);
  const signal = lifetime.signal;
  const promise = authorization.then(async () => {
    signal.throwIfAborted();
    const profile = await authorizedRequest<MyProfile>('/users/me');
    signal.throwIfAborted();
    if (!loginUserId || !uuidFormat.test(profile.id) || loginUserId.toLowerCase() !== profile.id.toLowerCase()) {
      throw new Error('Не удалось подтвердить аккаунт. Войди через Telegram ещё раз.');
    }
    verifiedUserId = profile.id.toLowerCase();
    return profile;
  }).catch(error => {
    if (!signal.aborted) clearSession();
    throw error;
  }).finally(() => {
    if (initialization?.promise === promise) initialization = null;
  });
  initialization = { initData, promise };
  return promise;
}

async function refreshTokens(): Promise<TokenPair> {
  if (!tokens) throw new Error('Пользователь не авторизован.');
  if (refresh) return refresh;
  const signal = lifetime.signal;
  const promise = refreshSession(tokens.refreshToken).then(response => {
    signal.throwIfAborted();
    saveTokens(response);
    return response;
  }).catch(error => {
    if (!signal.aborted) clearSession();
    throw error;
  }).finally(() => {
    if (refresh === promise) refresh = null;
  });
  refresh = promise;
  return promise;
}

export async function getAccessToken(): Promise<string> {
  if (!tokens) throw new Error('Пользователь не авторизован.');
  if (Date.now() >= expiresAt - 30_000) return (await refreshTokens()).accessToken;
  return tokens.accessToken;
}

export async function authorizedRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  return withAuthorizedSession((token, signal) => apiRequest<T>(path, { ...options, signal }, token), options.signal);
}

export async function withAuthorizedSession<T>(request: (token: string, signal: AbortSignal) => Promise<T>, externalSignal?: AbortSignal | null): Promise<T> {
  const currentSession = lifetime.signal;
  const signal = externalSignal ? AbortSignal.any([externalSignal, currentSession]) : currentSession;
  const accessToken = await getAccessToken();
  signal.throwIfAborted();
  try {
    return await request(accessToken, signal);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    signal.throwIfAborted();
    const updated = tokens && tokens.accessToken !== accessToken ? tokens : await refreshTokens();
    signal.throwIfAborted();
    try {
      return await request(updated.accessToken, signal);
    } catch (retryError) {
      if (!currentSession.aborted && retryError instanceof ApiError && retryError.status === 401) clearSession();
      throw retryError;
    }
  }
}

export async function signOut(): Promise<void> {
  const signal = lifetime.signal;
  try {
    if (!tokens) return;
    const accessToken = await getAccessToken();
    if (!signal.aborted && tokens) await logoutSession(accessToken, tokens.refreshToken);
  } finally {
    if (!signal.aborted) clearSession();
  }
}
