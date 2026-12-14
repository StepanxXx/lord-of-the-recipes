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

router.get('/current', ctrlWrapper(getCurrentUser));

router.patch(
  '/avatars',
  upload.single('avatar'),
  cleanupUploadedFile,
  ctrlWrapper(updateAvatar),
  handleUploadErrors,
);

router.get('/following', validateQuery(paginationSchema), ctrlWrapper(getUserFollowing));

router.get('/:id', validateParams(userIdParamSchema), ctrlWrapper(getUserById));

router.get(
  '/:id/followers',
  validateParams(userIdParamSchema),
  validateQuery(paginationSchema),
  ctrlWrapper(getUserFollowers),
);

router.post('/:id/follow', validateParams(userIdParamSchema), ctrlWrapper(followUser));

router.delete('/:id/follow', validateParams(userIdParamSchema), ctrlWrapper(unfollowUser));

export default router;
