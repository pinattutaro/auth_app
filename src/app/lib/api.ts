import type { getMeOutput } from "../server/modules/auth/auth.types";

export type ApiError = {
  message: string;
  code: string;
};

async function parseError(res: Response): Promise<ApiError> {
  try {
    const body = await res.json();
    return {
      message: body?.error?.message ?? "Unexpected error",
      code: body?.error?.code ?? "UNKNOWN_ERROR",
    };
  } catch {
    return { message: "Unexpected error", code: "UNKNOWN_ERROR" };
  }
}

export async function login(email: string, password: string): Promise<{ expiresIn: number }> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ authType: "credential", email, password }),
  });
  if (!res.ok) throw await parseError(res);
  return res.json();
}

export async function signup(email: string, password: string, name: string): Promise<{ expiresIn: number }> {
  const res = await fetch("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ authType: "credential", email, password, name }),
  });
  if (!res.ok) throw await parseError(res);
  return res.json();
}

export async function refresh(): Promise<{ expiresIn: number }> {
  const res = await fetch("/api/auth/refresh", {
    method: "POST",
    credentials: "include",
  });
  if (!res.ok) throw await parseError(res);
  return res.json();
}

export async function logout(): Promise<void> {
  await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "include",
  });
}

export async function authedFetch(url: string, options: RequestInit = {}): Promise<Response> {
  return fetch(url, { ...options, credentials: "include" });
}

export async function me(): Promise<getMeOutput> {
  const res = await fetch("/api/auth/me", { credentials: "include" });
  if (!res.ok) throw await parseError(res);
  return res.json();
}
