import type { NextFunction, Request, Response } from "express"
import { HttpError } from "../../middleware/error.middleware";

export const getTime = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const currentTime = new Date();
        res.json({ time: currentTime });
    } catch (error) {
        next(new HttpError(500, "Error fetching time"));
    }
}