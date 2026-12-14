import { beforeEach, describe, expect, it, vi } from 'vitest';

const { upload, destroy } = vi.hoisted(() => ({ upload: vi.fn(), destroy: vi.fn() }));

vi.mock('cloudinary', () => ({
  v2: { config: vi.fn(), uploader: { upload, destroy } },
}));

import HttpError from '../src/helpers/HttpError.js';
import {
  RECIPE_IMAGE_UPLOAD,
  deleteFromCloudinary,
  uploadToCloudinary,
} from '../src/helpers/uploadToCloudinary.js';

const RECIPE_URL =
  'https://res.cloudinary.com/demo/image/upload/v1700000000/foodies/recipes/recipe_u1_1.jpg';

describe('uploadToCloudinary', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uploads an avatar by default and returns the secure URL', async () => {
    upload.mockResolvedValueOnce({ secure_url: 'https://res.cloudinary.com/demo/avatar.jpg' });

    await expect(uploadToCloudinary('/tmp/avatar.png', 'u1')).resolves.toBe(
      'https://res.cloudinary.com/demo/avatar.jpg',
    );
    expect(upload).toHaveBeenCalledWith(
      '/tmp/avatar.png',
      expect.objectContaining({
        folder: 'foodies/avatars',
        public_id: expect.stringMatching(/^avatar_u1_\d+$/),
      }),
    );
  });

  it('uses the recipe options when given', async () => {
    upload.mockResolvedValueOnce({ secure_url: RECIPE_URL });

    await uploadToCloudinary('/tmp/recipe.png', 'u1', RECIPE_IMAGE_UPLOAD);

    expect(upload).toHaveBeenCalledWith(
      '/tmp/recipe.png',
      expect.objectContaining({
        folder: 'foodies/recipes',
        public_id: expect.stringMatching(/^recipe_u1_\d+$/),
        transformation: RECIPE_IMAGE_UPLOAD.transformation,
      }),
    );
  });

  it('maps an SDK failure to 502', async () => {
    upload.mockRejectedValueOnce(new Error('network down'));

    const error = await uploadToCloudinary('/tmp/avatar.png', 'u1').catch(e => e);

    expect(error).toBeInstanceOf(HttpError);
    expect(error).toMatchObject({ status: 502, message: 'Image upload failed' });
  });
});

describe('deleteFromCloudinary', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('destroys the image by the public id taken from its URL', async () => {
    destroy.mockResolvedValueOnce({ result: 'ok' });

    await deleteFromCloudinary(RECIPE_URL);

    expect(destroy).toHaveBeenCalledWith('foodies/recipes/recipe_u1_1');
  });

  it('skips empty and non-Cloudinary URLs', async () => {
    await deleteFromCloudinary(null);
    await deleteFromCloudinary('https://example.com/image.jpg');

    expect(destroy).not.toHaveBeenCalled();
  });

  it('ignores SDK failures', async () => {
    destroy.mockRejectedValueOnce(new Error('not found'));

    await expect(deleteFromCloudinary(RECIPE_URL)).resolves.toBeUndefined();
  });
});
