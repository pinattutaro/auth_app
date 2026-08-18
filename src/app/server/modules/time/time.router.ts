import { Router } from 'express';
import { getTime } from './time.controller';
import { authMiddleware } from '../../middleware/auth.middleware';

const router = Router();

router.get("/", authMiddleware, getTime);
export default router;