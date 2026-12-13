import { Router } from 'express';
import authMiddleware from '../middlewares/authMiddleware.js';
import {
  getCurrentUser,
  getUserById,
  updateAvatar,
  getUserFollowers,
  getUserFollowing,
  followUser,
  unfollowUser,
} from '../controllers/usersController.js';
import ctrlWrapper from '../helpers/ctrlWrapper.js';
import validateParams from '../middlewares/validateParams.js';
import { userIdParamSchema } from '../validators/usersValidator.js';
import validateQuery from '../middlewares/validateQuery.js';
import { upload } from '../middlewares/uploadMiddleware.js';
import { paginationSchema } from '../helpers/pagination.js';
import handleUploadErrors from '../middlewares/handleUploadErrors.js';
import cleanupUploadedFile from '../middlewares/cleanupUploadedFile.js';

const router = Router();

router.use(authMiddleware);

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User profiles, avatar uploads, and follower management
 */

/**
 * @swagger
 * /users/current:
 *   get:
 *     summary: Get current authenticated user profile with counters
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current user profile and counters
 *       401:
 *         description: Not authorized
 */
router.get('/current', ctrlWrapper(getCurrentUser));

/**
 * @swagger
 * /users/avatars:
 *   patch:
 *     summary: Update current user avatar
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [avatar]
 *             properties:
 *               avatar:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Updated avatar URL
 *       400:
 *         description: Missing or invalid image file
 *       401:
 *         description: Not authorized
 *       413:
 *         description: Avatar image exceeds the 5 MiB limit
 *       502:
 *         description: Image service failed to upload the avatar
 */
router.patch(
  '/avatars',
  upload.single('avatar'),
  cleanupUploadedFile,
  ctrlWrapper(updateAvatar),
  handleUploadErrors,
);

/**
 * @swagger
 * /users/following:
 *   get:
 *     summary: Get paginated list of users the current user follows
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 12
 *     responses:
 *       200:
 *         description: Paginated list of following users
 *       401:
 *         description: Not authorized
 */
router.get('/following', validateQuery(paginationSchema), ctrlWrapper(getUserFollowing));

/**
 * @swagger
 * /users/{id}:
 *   get:
 *     summary: Get user profile details by ID
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           example: clx9abc12000008l5f1g2h3j4
 *     responses:
 *       200:
 *         description: User profile with recipes and followers count
 *       400:
 *         description: Invalid user ID
 *       404:
 *         description: User not found
 */
router.get('/:id', validateParams(userIdParamSchema), ctrlWrapper(getUserById));

/**
 * @swagger
 * /users/{id}/followers:
 *   get:
 *     summary: Get paginated list of user followers
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           example: clx9abc12000008l5f1g2h3j4
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 12
 *     responses:
 *       200:
 *         description: Paginated list of followers
 *       404:
 *         description: User not found
 */
router.get(
  '/:id/followers',
  validateParams(userIdParamSchema),
  validateQuery(paginationSchema),
  ctrlWrapper(getUserFollowers),
);

/**
 * @swagger
 * /users/{id}/follow:
 *   post:
 *     summary: Follow a user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           example: clx9abc12000008l5f1g2h3j4
 *     responses:
 *       201:
 *         description: Followed successfully
 *       400:
 *         description: Cannot follow yourself or invalid ID
 *       404:
 *         description: User not found
 *       409:
 *         description: Already following this user
 */
router.post('/:id/follow', validateParams(userIdParamSchema), ctrlWrapper(followUser));

/**
 * @swagger
 * /users/{id}/follow:
 *   delete:
 *     summary: Unfollow a user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           example: clx9abc12000008l5f1g2h3j4
 *     responses:
 *       204:
 *         description: Unfollowed successfully
 *       400:
 *         description: Cannot unfollow yourself or invalid ID
 *       404:
 *         description: Follow relation not found
 */
router.delete('/:id/follow', validateParams(userIdParamSchema), ctrlWrapper(unfollowUser));

export default router;
