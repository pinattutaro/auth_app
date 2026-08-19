"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { getMeOutput } from "../server/modules/auth/auth.types";
import * as api from "../lib/api";
import type { ApiError } from "../lib/api";

type AuthContextValue = {
  user: getMeOutput | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  authedFetch: (url: string, options?: RequestInit) => Promise<Response>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<getMeOutput | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const refreshPromiseRef = useRef<Promise<boolean> | null>(null);

  const clearSession = useCallback(() => {
    setUser(null);
  }, []);

  // Only one refresh call runs at a time: concurrent 401s share the same
  // in-flight refresh so the rotating refresh token isn't invalidated by a
  // second request racing the first one's rotation.
  const refreshSession = useCallback((): Promise<boolean> => {
    if (refreshPromiseRef.current) return refreshPromiseRef.current;

    const pending = (async () => {
      try {
        await api.refresh();
        return true;
      } catch {
        return false;
      } finally {
        refreshPromiseRef.current = null;
      }
    })();

    refreshPromiseRef.current = pending;
    return pending;
  }, []);

  const authedFetch = useCallback(async (url: string, options: RequestInit = {}): Promise<Response> => {
    let res = await api.authedFetch(url, options);

    if (res.status === 401) {
      const refreshed = await refreshSession();
      if (!refreshed) {
        clearSession();
        return res;
      }
      res = await api.authedFetch(url, options);
      if (res.status === 401) {
        clearSession();
      }
    }

    return res;
  }, [refreshSession, clearSession]);

  useEffect(() => {
    (async () => {
      try {
        const currentUser = await api.me();
        setUser(currentUser);
        return;
      } catch {
        // No valid access token cookie; fall through to refresh.
      }

      try {
        const refreshed = await refreshSession();
        if (!refreshed) {
          clearSession();
          return;
        }
        const currentUser = await api.me();
        setUser(currentUser);
      } catch {
        clearSession();
      }
    })().finally(() => setIsLoading(false));
  }, [refreshSession, clearSession]);

  const login = useCallback(async (email: string, password: string) => {
    await api.login(email, password);
    const currentUser = await api.me();
    setUser(currentUser);
  }, []);

  const signup = useCallback(async (email: string, password: string, name: string) => {
    await api.signup(email, password, name);
    const currentUser = await api.me();
    setUser(currentUser);
  }, []);

  const logout = useCallback(async () => {
    await api.logout().catch(() => {});
    clearSession();
  }, [clearSession]);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, signup, logout, authedFetch }}>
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
