import { Router } from 'express';
import { login, refresh, logout, me, startOAuth, signup } from './auth.controller';
import { authMiddleware } from '../../middleware/auth.middleware';
import { loginRateLimiter, signupRateLimiter } from '../../middleware/rateLimit.middleware';

const router = Router();

router.get("/oauth/:provider", startOAuth);
router.post("/login", loginRateLimiter, login);
router.post("/signup", signupRateLimiter, signup);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/me", authMiddleware, me);

export default router;