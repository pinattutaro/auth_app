import type { NextFunction, Request, Response } from "express"
import { HttpError } from "../../middleware/error.middleware";
import { setAuthCookies, clearAuthCookies } from "./auth.cookies";
import {
    loginService,
    refreshService,
    logoutService,
    getMeService,
    startOAuthService,
    signupService
} from "./auth.service";

export const startOAuth = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { provider } = req.params;
        if (!provider) throw new HttpError(400, "Provider is required", "PROVIDER_REQUIRED");
        if (typeof provider !== "string") throw new HttpError(400, "Provider must be a string", "PROVIDER_STRING");

        const result = await startOAuthService(provider);
        res.status(200).json(result);
    } catch (err) {
        next(err);
    }
}

export const login = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await loginService({
            ...req.body,
            ...(req.ip !== undefined ? { ipAddress: req.ip } : {}),
            userAgent: req.headers['user-agent'] ?? "unknown",
        });
        setAuthCookies(res, result);
        res.status(200).json({ user: result.user, expiresIn: result.expiresIn });
    } catch (err) {
        next(err);
    }
}

export const refresh = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const refreshToken = req.cookies?.refreshToken as string | undefined;
        if (!refreshToken) {
            throw new HttpError(401, "Refresh token is required", "REFRESH_TOKEN_REQUIRED");
        }

        const result = await refreshService({
            refreshToken,
            ...(req.ip !== undefined ? { ipAddress: req.ip } : {}),
            userAgent: req.headers['user-agent'] ?? "unknown",
        });
        setAuthCookies(res, result);
        res.status(200).json({ expiresIn: result.expiresIn });
    } catch (err) {
        if (err instanceof HttpError && err.statusCode === 401) {
            clearAuthCookies(res);
        }
        next(err);
    }
}

export const logout = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const refreshToken = req.cookies?.refreshToken as string | undefined;
        if (refreshToken) {
            await logoutService({ refreshToken });
        }
        clearAuthCookies(res);
        res.status(200).json({ ok: true });
    } catch (err) {
        next(err);
    }
}

export const me = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user?.sub) {
            throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
        }

        const user = await getMeService(req.user.sub);
        res.status(200).json(user);
    } catch (err) {
        next(err);
    }
}

export const signup = async (req: Request, res: Response, next: NextFunction) => {
	try {
		const result = await signupService({
			...req.body,
			...(req.ip !== undefined ? { ipAddress: req.ip } : {}),
			userAgent: req.headers["user-agent"] ?? "unknown",
		});
		setAuthCookies(res, result);
		res.status(201).json({ user: result.user, expiresIn: result.expiresIn });
	} catch (err) {
		next(err);
	}
}