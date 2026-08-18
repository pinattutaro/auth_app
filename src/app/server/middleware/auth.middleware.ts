import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../config/db";

type AccessPayLoad = {
    sub: string;
    sid: string;
    exp: number;
    iat?: number;
}

const env = process.env;

export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const authHeader = req.headers.authorization;
        const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
        if (!token) {
            console.log("[authMiddleware] No token provided");
            return res.status(401).json({ error: "Unauthorized" });
        }

        const secret = env.JWT_SECRET;
        if (!secret) throw new Error("JWT_SECRET is not defined");

        const decoded = jwt.verify(token, secret) as AccessPayLoad;
        console.log("[authMiddleware] Decoded token:", decoded);

        const session = await prisma.session.findFirst({
            where: {
                id: decoded.sid,
                userId: decoded.sub,
                revokedAt: null,
                expiresAt: {
                    gt: new Date(),
                }
            }
        });

        if (!session) return res.status(401).json({ error: "Unauthorized" });

        req.user = {
            sub: decoded.sub,
            sid: decoded.sid,
        }
        next();
    } catch (err) {
        return res.status(401).json({ error: "Unauthorized" });
    }
}