import { Router } from 'express';
import { login, refresh, logout, me, startOAuth, signup } from './auth.controller';
import { authMiddleware } from '../../middleware/auth.middleware';

const router = Router();

router.get("/oauth/:provider", startOAuth);
router.post("/login", login);
router.post("/signup", signup);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/me", authMiddleware, me);

export default router;