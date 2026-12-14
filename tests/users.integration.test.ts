import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/helpers/uploadToCloudinary.js', () => ({
  RECIPE_IMAGE_UPLOAD: {
    folder: 'foodies/recipes',
    prefix: 'recipe',
    transformation: [],
  },
  uploadToCloudinary: vi.fn(
    async (_filePath: string, userId: string) =>
      `https://res.cloudinary.com/demo/image/upload/v1/foodies/avatars/avatar_${userId}_${Date.now()}.png`,
  ),
  deleteFromCloudinary: vi.fn(async () => {}),
}));

import app from '../src/app.js';
import prisma from '../src/config/prisma.js';
import HttpError from '../src/helpers/HttpError.js';
import { deleteFromCloudinary, uploadToCloudinary } from '../src/helpers/uploadToCloudinary.js';

const TEST_PASSWORD = 'StrongPass123';
const VALID_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64',
);
const UPLOAD_DIR = path.join(os.tmpdir(), 'foodies-uploads');
const countTempFiles = () => (fs.existsSync(UPLOAD_DIR) ? fs.readdirSync(UPLOAD_DIR).length : 0);

const createdEmails: string[] = [];

const registerUser = async (name: string, prefix: string) => {
  const email = `vitest-users-${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  createdEmails.push(email);
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password: TEST_PASSWORD });
  expect(res.status).toBe(201);
  return {
    user: res.body.user as { id: string; email: string },
    token: res.body.accessToken as string,
  };
};

describe('Users endpoints lifecycle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterAll(async () => {
    if (createdEmails.length) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
    }
    await prisma.$disconnect();
  });

  it('requires auth and returns current user profile and another user profile with counters', async () => {
    const unauth = await request(app).get('/api/users/current');
    expect(unauth.status).toBe(401);

    const user1 = await registerUser('Profile Owner', 'profile1');
    const user2 = await registerUser('Target Profile', 'profile2');

    const current = await request(app)
      .get('/api/users/current')
      .set('Authorization', `Bearer ${user1.token}`);

    expect(current.status).toBe(200);
    expect(current.body).toEqual({
      id: user1.user.id,
      name: 'Profile Owner',
      email: user1.user.email,
      avatar: null,
      recipesCount: 0,
      favoritesCount: 0,
      followersCount: 0,
      followingCount: 0,
    });

    const invalidId = await request(app)
      .get('/api/users/invalid-id!')
      .set('Authorization', `Bearer ${user1.token}`);
    expect(invalidId.status).toBe(400);

    const notFound = await request(app)
      .get('/api/users/clx9abc12000008l5f1g2h3j4')
      .set('Authorization', `Bearer ${user1.token}`);
    expect(notFound.status).toBe(404);

    const otherProfile = await request(app)
      .get(`/api/users/${user2.user.id}`)
      .set('Authorization', `Bearer ${user1.token}`);

    expect(otherProfile.status).toBe(200);
    expect(otherProfile.body).toEqual({
      id: user2.user.id,
      name: 'Target Profile',
      email: user2.user.email,
      avatar: null,
      recipesCount: 0,
      followersCount: 0,
    });
  });

  it('uploads avatar, cleans up temp files, and deletes previous Cloudinary avatar on update', async () => {
    const tempBefore = countTempFiles();
    const user = await registerUser('Avatar User', 'avatar');

    const missingFile = await request(app)
      .patch('/api/users/avatars')
      .set('Authorization', `Bearer ${user.token}`);
    expect(missingFile.status).toBe(400);

    const firstUrl = `https://res.cloudinary.com/demo/image/upload/v1/foodies/avatars/avatar_${user.user.id}_1.png`;
    const secondUrl = `https://res.cloudinary.com/demo/image/upload/v1/foodies/avatars/avatar_${user.user.id}_2.png`;
    vi.mocked(uploadToCloudinary).mockResolvedValueOnce(firstUrl).mockResolvedValueOnce(secondUrl);

    const firstUpload = await request(app)
      .patch('/api/users/avatars')
      .set('Authorization', `Bearer ${user.token}`)
      .attach('avatar', VALID_PNG, { filename: 'avatar1.png', contentType: 'image/png' });

    expect(firstUpload.status).toBe(200);
    expect(firstUpload.body).toEqual({ avatar: firstUrl });
    expect(deleteFromCloudinary).not.toHaveBeenCalled();

    const secondUpload = await request(app)
      .patch('/api/users/avatars')
      .set('Authorization', `Bearer ${user.token}`)
      .attach('avatar', VALID_PNG, { filename: 'avatar2.png', contentType: 'image/png' });

    expect(secondUpload.status).toBe(200);
    expect(secondUpload.body).toEqual({ avatar: secondUrl });
    expect(deleteFromCloudinary).toHaveBeenCalledWith(firstUrl);
    expect(countTempFiles()).toBe(tempBefore);
  });

  it('returns 502 and keeps the current avatar when the image upload fails', async () => {
    const tempBefore = countTempFiles();
    const user = await registerUser('Avatar Failure', 'avatar-fail');
    vi.mocked(uploadToCloudinary).mockRejectedValueOnce(new HttpError(502, 'Image upload failed'));

    const res = await request(app)
      .patch('/api/users/avatars')
      .set('Authorization', `Bearer ${user.token}`)
      .attach('avatar', VALID_PNG, { filename: 'avatar.png', contentType: 'image/png' });

    expect(res.status).toBe(502);
    expect(res.body.message).toBe('Image upload failed');
    expect(deleteFromCloudinary).not.toHaveBeenCalled();
    const stored = await prisma.user.findUnique({
      where: { id: user.user.id },
      select: { avatar: true },
    });
    expect(stored?.avatar).toBeNull();
    expect(countTempFiles()).toBe(tempBefore);
  });

  it('masks the message of an unexpected error as Internal Server Error', async () => {
    const user = await registerUser('Avatar Crash', 'avatar-crash');
    vi.mocked(uploadToCloudinary).mockRejectedValueOnce(new Error('upstream detail'));

    const res = await request(app)
      .patch('/api/users/avatars')
      .set('Authorization', `Bearer ${user.token}`)
      .attach('avatar', VALID_PNG, { filename: 'avatar.png', contentType: 'image/png' });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ message: 'Internal Server Error' });
  });

  it('handles follow, duplicate follow, followers/following pagination, and unfollow', async () => {
    const follower = await registerUser('Follower User', 'follower');
    const target = await registerUser('Followed User', 'followed');

    const selfFollow = await request(app)
      .post(`/api/users/${follower.user.id}/follow`)
      .set('Authorization', `Bearer ${follower.token}`);
    expect(selfFollow.status).toBe(400);

    const missingTarget = await request(app)
      .post('/api/users/clx9abc12000008l5f1g2h3j4/follow')
      .set('Authorization', `Bearer ${follower.token}`);
    expect(missingTarget.status).toBe(404);

    const followRes = await request(app)
      .post(`/api/users/${target.user.id}/follow`)
      .set('Authorization', `Bearer ${follower.token}`);
    expect(followRes.status).toBe(201);
    expect(followRes.body).toEqual({ message: 'Followed successfully' });

    const duplicateFollow = await request(app)
      .post(`/api/users/${target.user.id}/follow`)
      .set('Authorization', `Bearer ${follower.token}`);
    expect(duplicateFollow.status).toBe(409);

    const invalidPagination = await request(app)
      .get('/api/users/following?page=0')
      .set('Authorization', `Bearer ${follower.token}`);
    expect(invalidPagination.status).toBe(400);

    const followingRes = await request(app)
      .get('/api/users/following?page=1&limit=10')
      .set('Authorization', `Bearer ${follower.token}`);
    expect(followingRes.status).toBe(200);
    expect(followingRes.body.pagination.total).toBe(1);
    expect(followingRes.body.data[0].id).toBe(target.user.id);

    const followersRes = await request(app)
      .get(`/api/users/${target.user.id}/followers?page=1&limit=10`)
      .set('Authorization', `Bearer ${follower.token}`);
    expect(followersRes.status).toBe(200);
    expect(followersRes.body.pagination.total).toBe(1);
    expect(followersRes.body.data[0].id).toBe(follower.user.id);

    const selfUnfollow = await request(app)
      .delete(`/api/users/${follower.user.id}/follow`)
      .set('Authorization', `Bearer ${follower.token}`);
    expect(selfUnfollow.status).toBe(400);

    const unfollowRes = await request(app)
      .delete(`/api/users/${target.user.id}/follow`)
      .set('Authorization', `Bearer ${follower.token}`);
    expect(unfollowRes.status).toBe(204);

    const repeatUnfollow = await request(app)
      .delete(`/api/users/${target.user.id}/follow`)
      .set('Authorization', `Bearer ${follower.token}`);
    expect(repeatUnfollow.status).toBe(404);
  });
});
