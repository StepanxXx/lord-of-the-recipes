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
 *   description: >-
 *     User authentication and session management. Cookie mode is the default transport:
 *     refresh tokens are stored in an HttpOnly `refreshToken` cookie scoped to `/api/auth`,
 *     and JSON responses include only `accessToken`. Clients that cannot use cookies may opt
 *     into body transport by sending the header `X-Refresh-Token-Transport: body`, in which
 *     case `refreshToken` is returned in JSON responses and accepted in the `/auth/refresh`
 *     request body.
 *
 * components:
 *   parameters:
 *     RefreshTokenTransportHeader:
 *       in: header
 *       name: X-Refresh-Token-Transport
 *       required: false
 *       description: >-
 *         Optional refresh token transport override. Omit for the default cookie mode
 *         (`HttpOnly` `refreshToken` cookie). Set to `body` to receive `refreshToken`
 *         in JSON responses and send it in the `/auth/refresh` JSON body instead of a cookie.
 *       schema:
 *         type: string
 *         enum: [body]
 *         example: body
 *   schemas:
 *     AuthUser:
 *       type: object
 *       required: [id, name, email, avatar]
 *       properties:
 *         id:
 *           type: string
 *           example: clx9abc12000008l5f1g2h3j4
 *         name:
 *           type: string
 *           example: John Doe
 *         email:
 *           type: string
 *           format: email
 *           example: john@example.com
 *         avatar:
 *           type: string
 *           nullable: true
 *           example: null
 *     AuthSessionResponse:
 *       type: object
 *       required: [user, accessToken]
 *       properties:
 *         user:
 *           $ref: '#/components/schemas/AuthUser'
 *         accessToken:
 *           type: string
 *           description: Short-lived JWT access token for Bearer authentication
 *           example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *         refreshToken:
 *           type: string
 *           description: >-
 *             Optional. Returned only when `X-Refresh-Token-Transport: body` is sent.
 *             In default cookie mode, the refresh token is set in the `HttpOnly`
 *             `refreshToken` cookie and omitted from JSON.
 *           example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *     RefreshTokenResponse:
 *       type: object
 *       required: [accessToken]
 *       properties:
 *         accessToken:
 *           type: string
 *           description: Newly issued JWT access token
 *           example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *         refreshToken:
 *           type: string
 *           description: >-
 *             Optional. Returned only when `X-Refresh-Token-Transport: body` is sent.
 *             In default cookie mode, the rotated refresh token is written to the
 *             `HttpOnly` `refreshToken` cookie and omitted from JSON.
 *           example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *     AuthErrorResponse:
 *       type: object
 *       required: [message]
 *       properties:
 *         message:
 *           type: string
 *           example: Not authorized
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     description: >-
 *       Creates a new user and opens a session. Default cookie mode sets the `HttpOnly`
 *       `refreshToken` cookie and returns `{ user, accessToken }`. With
 *       `X-Refresh-Token-Transport: body`, clears the cookie and includes `refreshToken` in JSON.
 *     tags: [Auth]
 *     parameters:
 *       - $ref: '#/components/parameters/RefreshTokenTransportHeader'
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
 *                 minLength: 2
 *                 maxLength: 50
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
 *         description: >-
 *           User registered successfully. In default cookie mode, also sets the
 *           `refreshToken` HttpOnly cookie (`Path=/api/auth`).
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthSessionResponse'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthErrorResponse'
 *       409:
 *         description: Email is already registered
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthErrorResponse'
 *             example:
 *               message: Email in use
 *       429:
 *         description: Too many requests (max 10 requests per 15 minutes)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthErrorResponse'
 *             example:
 *               message: Too many requests
 */
router.post('/register', authRateLimiter, validateBody(registerSchema), ctrlWrapper(register));

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Log in an existing user
 *     description: >-
 *       Authenticates a user and creates a new session without revoking existing sessions
 *       on other devices. Default cookie mode sets the `HttpOnly` `refreshToken` cookie and
 *       returns `{ user, accessToken }`. With `X-Refresh-Token-Transport: body`, clears the
 *       cookie and includes `refreshToken` in JSON.
 *     tags: [Auth]
 *     parameters:
 *       - $ref: '#/components/parameters/RefreshTokenTransportHeader'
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
 *         description: >-
 *           Login successful. In default cookie mode, also sets the `refreshToken`
 *           HttpOnly cookie (`Path=/api/auth`).
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthSessionResponse'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthErrorResponse'
 *       401:
 *         description: Invalid email or password
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthErrorResponse'
 *             example:
 *               message: Invalid credentials
 *       429:
 *         description: Too many requests (max 10 requests per 15 minutes)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthErrorResponse'
 *             example:
 *               message: Too many requests
 */
router.post('/login', authRateLimiter, validateBody(loginSchema), ctrlWrapper(login));

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Rotate refresh token and issue a new access token
 *     description: >-
 *       Rotates the refresh token for the current session (the previous refresh token is
 *       immediately invalidated). Default cookie mode reads `refreshToken` from the
 *       `HttpOnly` cookie, sets the rotated cookie, and returns `{ accessToken }`.
 *       With `X-Refresh-Token-Transport: body`, reads `refreshToken` from the JSON request
 *       body, clears the cookie, and returns `{ accessToken, refreshToken }`.
 *     tags: [Auth]
 *     parameters:
 *       - $ref: '#/components/parameters/RefreshTokenTransportHeader'
 *     requestBody:
 *       required: false
 *       description: 'Required only when `X-Refresh-Token-Transport: body` is set.'
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 description: Refresh token for body transport mode only
 *                 example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *     responses:
 *       200:
 *         description: >-
 *           Token pair rotated successfully. In default cookie mode, also updates the
 *           `refreshToken` HttpOnly cookie (`Path=/api/auth`).
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RefreshTokenResponse'
 *       401:
 *         description: Missing, invalid, expired, or already used refresh token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthErrorResponse'
 *             example:
 *               message: Invalid or expired refresh token
 *       429:
 *         description: Too many requests (max 30 requests per 15 minutes)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthErrorResponse'
 *             example:
 *               message: Too many requests
 */
router.post('/refresh', refreshRateLimiter, ctrlWrapper(refresh));

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Log out current device and invalidate current session
 *     description: >-
 *       Revokes only the current session identified by the Bearer access token and clears
 *       the `refreshToken` cookie. Sessions on other devices remain active.
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       204:
 *         description: Logged out successfully (no content)
 *       401:
 *         description: Missing, invalid, or revoked Bearer access token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthErrorResponse'
 *             example:
 *               message: Not authorized
 */
router.post('/logout', authMiddleware, ctrlWrapper(logout));

/**
 * @swagger
 * /auth/logout-all:
 *   post:
 *     summary: Log out current user from all devices and invalidate all sessions
 *     description: >-
 *       Revokes all active sessions for the authenticated user across all devices and clears
 *       the `refreshToken` cookie.
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       204:
 *         description: Logged out from all devices successfully (no content)
 *       401:
 *         description: Missing, invalid, or revoked Bearer access token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthErrorResponse'
 *             example:
 *               message: Not authorized
 */
router.post('/logout-all', authMiddleware, ctrlWrapper(logoutAll));

export default router;
