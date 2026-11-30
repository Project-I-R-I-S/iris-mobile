import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { apiClient, setAuthFailureHandler } from '@/api/client';
import { AuthResponse, User } from '@/api/types';
import { tokenStorage } from '@/auth/tokenStorage';
import { deviceTimezone } from '@/utils/date';
import { isNetworkError } from '@/utils/errors';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  /** Cold start couldn't reach the API but a session exists; offer a retry instead of logging out. */
  isOffline: boolean;
  retryRestore: () => void;
  signup: (email: string, password: string, displayName?: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogleIdToken: (idToken: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  /** Replace the cached user with a fresh copy from the server (e.g. a PATCH response). */
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const queryClient = useQueryClient();

  const applyAuthResponse = useCallback(async (res: AuthResponse) => {
    await tokenStorage.setTokens(res.accessToken, res.refreshToken);
    setUserState(res.user);
  }, []);

  const clearSession = useCallback(async () => {
    await tokenStorage.clear();
    setUserState(null);
    queryClient.clear();
  }, [queryClient]);

  const signup = useCallback(
    async (email: string, password: string, displayName?: string) => {
      const { data } = await apiClient.post<AuthResponse>('/api/v1/auth/signup', {
        email,
        password,
        displayName,
        timezone: deviceTimezone(),
      });
      await applyAuthResponse(data);
    },
    [applyAuthResponse],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const { data } = await apiClient.post<AuthResponse>('/api/v1/auth/login', {
        email,
        password,
      });
      await applyAuthResponse(data);
    },
    [applyAuthResponse],
  );

  const loginWithGoogleIdToken = useCallback(
    async (idToken: string) => {
      const { data } = await apiClient.post<AuthResponse>('/api/v1/auth/google', {
        idToken,
        timezone: deviceTimezone(),
      });
      await applyAuthResponse(data);
    },
    [applyAuthResponse],
  );

  const logout = useCallback(async () => {
    const refreshToken = await tokenStorage.getRefreshToken();
    if (refreshToken) {
      // Best-effort: clear locally regardless of server response.
      apiClient.post('/api/v1/auth/logout', { refreshToken }).catch(() => undefined);
    }
    await clearSession();
  }, [clearSession]);

  const refreshMe = useCallback(async () => {
    const { data } = await apiClient.get<User>('/api/v1/users/me');
    setUserState(data);
  }, []);

  // Restore session on cold start. A network failure keeps the tokens and shows
  // a retry screen; only an auth failure (handled by the interceptor) signs out.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setIsLoading(true);
      setIsOffline(false);
      try {
        const token = await tokenStorage.getAccessToken();
        if (!token) return;
        const { data } = await apiClient.get<User>('/api/v1/users/me');
        if (!cancelled) setUserState(data);
      } catch (err) {
        if (cancelled) return;
        if (isNetworkError(err)) {
          setIsOffline(true);
        } else {
          await clearSession();
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [clearSession, restoreAttempt]);

  // Let the axios interceptor tell us when a refresh has failed permanently.
  useEffect(() => {
    setAuthFailureHandler(() => {
      clearSession();
    });
    return () => setAuthFailureHandler(null);
  }, [clearSession]);

  const retryRestore = useCallback(() => setRestoreAttempt((n) => n + 1), []);
  const setUser = useCallback((next: User) => setUserState(next), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: user !== null,
      isOffline,
      retryRestore,
      signup,
      login,
      loginWithGoogleIdToken,
      logout,
      refreshMe,
      setUser,
    }),
    [user, isLoading, isOffline, retryRestore, signup, login, loginWithGoogleIdToken, logout, refreshMe, setUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
