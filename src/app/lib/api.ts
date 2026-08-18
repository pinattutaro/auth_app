import type { LoginOutput, getMeOutput } from "../server/modules/auth/auth.types";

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

export async function login(email: string, password: string): Promise<LoginOutput> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ authType: "credential", email, password }),
  });
  if (!res.ok) throw await parseError(res);
  return res.json();
}

export async function signup(email: string, password: string, name: string): Promise<LoginOutput> {
  const res = await fetch("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ authType: "credential", email, password, name }),
  });
  if (!res.ok) throw await parseError(res);
  return res.json();
}

export async function refresh(refreshToken: string): Promise<{ accessToken: string; refreshToken: string; expiresIn: number }> {
  const res = await fetch("/api/auth/refresh", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });
  if (!res.ok) throw await parseError(res);
  return res.json();
}

export async function logout(refreshToken: string): Promise<void> {
  await fetch("/api/auth/logout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });
}

export async function authedFetch(url: string, accessToken: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${accessToken}`);
  return fetch(url, { ...options, headers });
}

export async function me(accessToken: string): Promise<getMeOutput> {
  const res = await fetch("/api/auth/me", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw await parseError(res);
  return res.json();
}
