import { Router } from 'express';
import authMiddleware from '../middlewares/authMiddleware.js';
import { authRateLimiter, refreshRateLimiter } from '../middlewares/rateLimiters.js';
import validateBody from '../middlewares/validateBody.js';
import { loginSchema, registerSchema } from '../validators/authValidator.js';
import ctrlWrapper from '../helpers/ctrlWrapper.js';
import { login, logout, logoutAll, refresh, register } from '../controllers/authController.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: User authentication and session management
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name:
 *                 type: string
 *                 example: John Doe
 *               email:
 *                 type: string
 *                 format: email
 *                 example: john@example.com
 *               password:
 *                 type: string
 *                 minLength: 6
 *                 example: StrongPass123
 *     responses:
 *       201:
 *         description: User registered successfully
 *       400:
 *         description: Validation error
 *       409:
 *         description: Email is already registered
 *       429:
 *         description: Too many requests
 */
router.post('/register', authRateLimiter, validateBody(registerSchema), ctrlWrapper(register));

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Log in an existing user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: john@example.com
 *               password:
 *                 type: string
 *                 example: StrongPass123
 *     responses:
 *       200:
 *         description: Login successful
 *       400:
 *         description: Validation error
 *       401:
 *         description: Invalid email or password
 *       429:
 *         description: Too many requests
 */
router.post('/login', authRateLimiter, validateBody(loginSchema), ctrlWrapper(login));

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Rotate refresh token cookie and issue a new access token
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: Token pair rotated successfully
 *       401:
 *         description: Missing, invalid, or expired refresh token cookie
 *       429:
 *         description: Too many requests
 */
router.post('/refresh', refreshRateLimiter, ctrlWrapper(refresh));

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Log out current user and invalidate session token
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       204:
 *         description: Logged out successfully (no content)
 *       401:
 *         description: Missing, invalid, or revoked Bearer token
 */
router.post('/logout', authMiddleware, ctrlWrapper(logout));

/**
 * @swagger
 * /auth/logout-all:
 *   post:
 *     summary: Log out current user from all devices and invalidate all sessions
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       204:
 *         description: Logged out from all devices successfully (no content)
 *       401:
 *         description: Missing, invalid, or revoked Bearer token
 */
router.post('/logout-all', authMiddleware, ctrlWrapper(logoutAll));

export default router;
