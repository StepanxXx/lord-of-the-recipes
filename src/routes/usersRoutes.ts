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
 *
 * components:
 *   schemas:
 *     CurrentUserProfile:
 *       type: object
 *       required: [id, name, email, avatar, recipesCount, favoritesCount, followersCount, followingCount]
 *       properties:
 *         id:
 *           type: string
 *         name:
 *           type: string
 *         email:
 *           type: string
 *           format: email
 *         avatar:
 *           type: string
 *           nullable: true
 *         recipesCount:
 *           type: integer
 *           minimum: 0
 *         favoritesCount:
 *           type: integer
 *           minimum: 0
 *         followersCount:
 *           type: integer
 *           minimum: 0
 *         followingCount:
 *           type: integer
 *           minimum: 0
 *     UserProfile:
 *       type: object
 *       required: [id, name, email, avatar, recipesCount, followersCount]
 *       properties:
 *         id:
 *           type: string
 *         name:
 *           type: string
 *         email:
 *           type: string
 *           format: email
 *         avatar:
 *           type: string
 *           nullable: true
 *         recipesCount:
 *           type: integer
 *           minimum: 0
 *         followersCount:
 *           type: integer
 *           minimum: 0
 *     UserRecipePreview:
 *       type: object
 *       required: [id, title, thumb]
 *       properties:
 *         id:
 *           type: string
 *         title:
 *           type: string
 *         thumb:
 *           type: string
 *           nullable: true
 *     UserListItem:
 *       type: object
 *       required: [id, name, avatar, recipesCount, recipes]
 *       properties:
 *         id:
 *           type: string
 *         name:
 *           type: string
 *         avatar:
 *           type: string
 *           nullable: true
 *         recipesCount:
 *           type: integer
 *           minimum: 0
 *         recipes:
 *           type: array
 *           maxItems: 4
 *           items:
 *             $ref: '#/components/schemas/UserRecipePreview'
 *     UserListPage:
 *       type: object
 *       required: [data, pagination]
 *       properties:
 *         data:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/UserListItem'
 *         pagination:
 *           $ref: '#/components/schemas/Pagination'
 *     AvatarResponse:
 *       type: object
 *       required: [avatar]
 *       properties:
 *         avatar:
 *           type: string
 *           format: uri
 *     FollowResponse:
 *       type: object
 *       required: [message]
 *       properties:
 *         message:
 *           type: string
 *           example: Followed successfully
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
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CurrentUserProfile'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: Authenticated user no longer exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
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
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AvatarResponse'
 *       400:
 *         description: Missing or invalid image file
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: Authenticated user no longer exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       413:
 *         description: Avatar image exceeds the 5 MiB limit
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       502:
 *         description: Image service failed to upload the avatar
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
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
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *     responses:
 *       200:
 *         description: Paginated list of following users
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserListPage'
 *       400:
 *         $ref: '#/components/responses/InvalidQuery'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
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
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserProfile'
 *       400:
 *         description: Invalid user ID
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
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
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *     responses:
 *       200:
 *         description: Paginated list of followers
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserListPage'
 *       400:
 *         description: Invalid user ID or pagination query
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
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
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/FollowResponse'
 *       400:
 *         description: Cannot follow yourself or invalid ID
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       409:
 *         description: Already following this user
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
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
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: Follow relation not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.delete('/:id/follow', validateParams(userIdParamSchema), ctrlWrapper(unfollowUser));

export default router;
