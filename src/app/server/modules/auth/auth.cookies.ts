import type { Response } from "express";
import { REFRESH_TOKEN_TTL_DAY } from "./auth.service";

const ACCESS_TOKEN_COOKIE = "accessToken";
const REFRESH_TOKEN_COOKIE = "refreshToken";
const REFRESH_TOKEN_PATH = "/api/auth";
const isProduction = process.env.NODE_ENV === "production";

export const setAuthCookies = (
    res: Response,
    { accessToken, refreshToken, expiresIn }: { accessToken: string; refreshToken: string; expiresIn: number }
): void => {
    res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/api",
        maxAge: expiresIn * 1000,
    });
    res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: REFRESH_TOKEN_PATH,
        maxAge: REFRESH_TOKEN_TTL_DAY * 24 * 60 * 60 * 1000,
    });
};

export const clearAuthCookies = (res: Response): void => {
    res.clearCookie(ACCESS_TOKEN_COOKIE, { path: "/api" });
    res.clearCookie(REFRESH_TOKEN_COOKIE, { path: REFRESH_TOKEN_PATH });
};
