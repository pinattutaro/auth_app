"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { getMeOutput } from "../server/modules/auth/auth.types";
import * as api from "../lib/api";
import type { ApiError } from "../lib/api";

const REFRESH_TOKEN_KEY = "refreshToken";
const ACCESS_TOKEN_KEY = "accessToken";

type AuthContextValue = {
  user: getMeOutput | null;
  accessToken: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  authedFetch: (url: string, options?: RequestInit) => Promise<Response>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<getMeOutput | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const refreshPromiseRef = useRef<Promise<string | null> | null>(null);

  const clearSession = useCallback(() => {
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    setAccessToken(null);
    setUser(null);
  }, []);

  // Only one refresh call runs at a time: concurrent 401s share the same
  // in-flight refresh so the rotating refresh token isn't invalidated by a
  // second request racing the first one's rotation.
  const refreshSession = useCallback((): Promise<string | null> => {
    if (refreshPromiseRef.current) return refreshPromiseRef.current;

    const storedRefreshToken = window.localStorage.getItem(REFRESH_TOKEN_KEY);
    if (!storedRefreshToken) return Promise.resolve(null);

    const pending = (async () => {
      try {
        const refreshed = await api.refresh(storedRefreshToken);
        window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshed.refreshToken);
        window.localStorage.setItem(ACCESS_TOKEN_KEY, refreshed.accessToken);
        setAccessToken(refreshed.accessToken);
        return refreshed.accessToken;
      } catch {
        return null;
      } finally {
        refreshPromiseRef.current = null;
      }
    })();

    refreshPromiseRef.current = pending;
    return pending;
  }, []);

  // Sends an authenticated request; on a 401 it refreshes the access token
  // and retries once, logging the user out if the retry still fails.
  const authedFetch = useCallback(async (url: string, options: RequestInit = {}): Promise<Response> => {
    let res = accessToken
      ? await api.authedFetch(url, accessToken, options)
      : new Response(null, { status: 401 });

    if (res.status === 401) {
      const newAccessToken = await refreshSession();
      if (!newAccessToken) {
        clearSession();
        return res;
      }
      res = await api.authedFetch(url, newAccessToken, options);
      if (res.status === 401) {
        clearSession();
      }
    }

    return res;
  }, [accessToken, refreshSession, clearSession]);

  useEffect(() => {
    const storedRefreshToken = window.localStorage.getItem(REFRESH_TOKEN_KEY);
    const storedAccessToken = window.localStorage.getItem(ACCESS_TOKEN_KEY);
    if (!storedRefreshToken) {
      setIsLoading(false);
      return;
    }

    (async () => {
      try {
        if (storedAccessToken) {
          try {
            const currentUser = await api.me(storedAccessToken);
            setAccessToken(storedAccessToken);
            setUser(currentUser);
            return;
          } catch {
            // Access token expired or invalid; fall through to refresh.
          }
        }

        const newAccessToken = await refreshSession();
        if (!newAccessToken) {
          clearSession();
          return;
        }
        const currentUser = await api.me(newAccessToken);
        setUser(currentUser);
      } catch {
        clearSession();
      } finally {
        setIsLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applySession = useCallback(async (result: { accessToken: string; refreshToken: string }) => {
    window.localStorage.setItem(REFRESH_TOKEN_KEY, result.refreshToken);
    window.localStorage.setItem(ACCESS_TOKEN_KEY, result.accessToken);
    setAccessToken(result.accessToken);
    const currentUser = await api.me(result.accessToken);
    setUser(currentUser);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api.login(email, password);
    await applySession(result);
  }, [applySession]);

  const signup = useCallback(async (email: string, password: string, name: string) => {
    const result = await api.signup(email, password, name);
    await applySession(result);
  }, [applySession]);

  const logout = useCallback(async () => {
    const storedRefreshToken = window.localStorage.getItem(REFRESH_TOKEN_KEY);
    if (storedRefreshToken) {
      await api.logout(storedRefreshToken).catch(() => {});
    }
    clearSession();
  }, [clearSession]);

  return (
    <AuthContext.Provider value={{ user, accessToken, isLoading, login, signup, logout, authedFetch }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}

export function isApiError(err: unknown): err is ApiError {
  return typeof err === "object" && err !== null && "message" in err && "code" in err;
}
