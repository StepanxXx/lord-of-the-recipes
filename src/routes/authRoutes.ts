import { Router } from 'express';
import authMiddleware from '../middlewares/authMiddleware.js';
import { authRateLimiter, refreshRateLimiter } from '../middlewares/rateLimiters.js';
import validateBody from '../middlewares/validateBody.js';
import { loginSchema, registerSchema } from '../validators/authValidator.js';
import ctrlWrapper from '../helpers/ctrlWrapper.js';
import { login, logout, logoutAll, refresh, register } from '../controllers/authController.js';

const router = Router();

router.post('/register', authRateLimiter, validateBody(registerSchema), ctrlWrapper(register));

router.post('/login', authRateLimiter, validateBody(loginSchema), ctrlWrapper(login));

router.post('/refresh', refreshRateLimiter, ctrlWrapper(refresh));

router.post('/logout', authMiddleware, ctrlWrapper(logout));

router.post('/logout-all', authMiddleware, ctrlWrapper(logoutAll));

export default router;
