import type { ErrorRequestHandler, RequestHandler } from "express";

export class HttpError extends Error {
    public readonly statusCode: number;
    public readonly code: string;
    public readonly details?: unknown;

    constructor(statusCode: number, message: string, code = "HTTP_ERROR", details?: unknown) {
        super(message);
        this.name = "HttpError";
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
    }
}

export const notFoundHandler: RequestHandler = (req, _res, next) => {
    next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`, "ROUTE_NOT_FOUND"));
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    if (err instanceof HttpError) {
        return res.status(err.statusCode).json({
            error: {
                message: err.message,
                code: err.code,
                details: err.details ?? null,
            },
        });
    }

    const message = err instanceof Error ? err.message : "Internal Server Error";
    console.error("[errorHandler] Unhandled error:", err);

    return res.status(500).json({
        error: {
            message,
            code: "INTERNAL_SERVER_ERROR",
            details: null,
        },
    });
};