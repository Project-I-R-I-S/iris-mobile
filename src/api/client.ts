import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import Constants from 'expo-constants';

import { tokenStorage } from '@/auth/tokenStorage';

const API_BASE_URL =
  (Constants.expoConfig?.extra?.apiBaseUrl as string) ?? 'http://localhost:8080';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Callback the AuthContext registers so the interceptor can clear session
 * state when a refresh fails. Keeps the API layer decoupled from React.
 */
let onAuthFailure: (() => void) | null = null;
export function setAuthFailureHandler(handler: (() => void) | null): void {
  onAuthFailure = handler;
}

// -------- Request: attach bearer token --------
apiClient.interceptors.request.use(async (config) => {
  const token = await tokenStorage.getAccessToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// -------- Response: refresh on 401 (single flight) --------

/**
 * `rejected`: the server refused the refresh token, so the session is over.
 * `unreachable`: no HTTP response (offline, server asleep). Keep the tokens;
 * the user is still signed in and the next request can try again.
 */
type RefreshResult = { kind: 'ok'; accessToken: string } | { kind: 'rejected' } | { kind: 'unreachable' };

let refreshInFlight: Promise<RefreshResult> | null = null;

async function refreshAccessToken(): Promise<RefreshResult> {
  const refreshToken = await tokenStorage.getRefreshToken();
  if (!refreshToken) return { kind: 'rejected' };

  try {
    // Bare axios call so we skip our own interceptors.
    const res = await axios.post(
      `${API_BASE_URL}/api/v1/auth/refresh`,
      { refreshToken },
      { headers: { 'Content-Type': 'application/json' }, timeout: 15000 },
    );
    const { accessToken, refreshToken: newRefresh } = res.data;
    await tokenStorage.setTokens(accessToken, newRefresh);
    return { kind: 'ok', accessToken };
  } catch (err) {
    if (axios.isAxiosError(err) && err.response && err.response.status < 500 && err.response.status !== 429) {
      await tokenStorage.clear();
      return { kind: 'rejected' };
    }
    return { kind: 'unreachable' };
  }
}

const AUTH_ENDPOINTS = ['/auth/refresh', '/auth/login', '/auth/signup', '/auth/google'];

apiClient.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as (AxiosRequestConfig & { _retried?: boolean }) | undefined;

    if (!original || error.response?.status !== 401 || original._retried) {
      return Promise.reject(error);
    }
    // A 401 from an auth endpoint means bad credentials, not an expired session.
    if (AUTH_ENDPOINTS.some((path) => original.url?.includes(path))) {
      return Promise.reject(error);
    }

    original._retried = true;

    if (!refreshInFlight) {
      refreshInFlight = refreshAccessToken().finally(() => {
        refreshInFlight = null;
      });
    }
    const result = await refreshInFlight;

    if (result.kind === 'rejected') {
      onAuthFailure?.();
      return Promise.reject(error);
    }
    if (result.kind === 'unreachable') {
      return Promise.reject(error);
    }

    if (original.headers) {
      (original.headers as Record<string, string>).Authorization = `Bearer ${result.accessToken}`;
    }
    return apiClient(original);
  },
);
