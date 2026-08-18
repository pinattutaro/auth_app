import rateLimit from "express-rate-limit";
import { HttpError } from "./error.middleware";

const rateLimitHandler: import("express-rate-limit").Options["handler"] = (_req, _res, next) => {
    next(new HttpError(429, "Too many attempts. Please try again later.", "RATE_LIMIT_EXCEEDED"));
};

export const loginRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    // windowMs: 60 * 1000, // 1 minute
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    handler: rateLimitHandler,
});

export const signupRateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    handler: rateLimitHandler,
});
