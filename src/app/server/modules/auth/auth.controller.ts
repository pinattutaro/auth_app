import type { NextFunction, Request, Response } from "express"
import { HttpError } from "../../middleware/error.middleware";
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
        res.status(200).json(result);
    } catch (err) {
        next(err);
    }
}

export const refresh = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const refreshToken = req.body.refreshToken as string;
        if (!refreshToken) {
            throw new HttpError(400, "Refresh token is required", "REFRESH_TOKEN_REQUIRED");
        }

        const result = await refreshService({
            refreshToken,
            ...(req.ip !== undefined ? { ipAddress: req.ip } : {}),
            userAgent: req.headers['user-agent'] ?? "unknown",
        });
        res.status(200).json(result);
    } catch (err) {
        next(err);
    }
}

export const logout = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const refreshToken = req.body.refreshToken as string;
        if (!refreshToken) {
            throw new HttpError(400, "Refresh token is required", "REFRESH_TOKEN_REQUIRED");
        }

        await logoutService({ refreshToken });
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
		res.status(201).json(result);
	} catch (err) {
		next(err);
	}
}