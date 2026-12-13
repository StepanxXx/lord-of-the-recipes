import type { Request, Response } from 'express';
import prisma from '../config/prisma.js';
import HttpError from '../helpers/HttpError.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../helpers/uploadToCloudinary.js';
import { countPagination, getSkip, PaginationQuery } from '../helpers/pagination.js';

export const getCurrentUser = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Not authorized');
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.sub },
    select: {
      id: true,
      name: true,
      email: true,
      avatar: true,
      _count: {
        select: {
          recipes: true,
          favorites: true,
          followers: true,
          following: true,
        },
      },
    },
  });
  if (!user) {
    throw new HttpError(404, 'User not found');
  }

  res.status(200).json({
    id: user.id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    recipesCount: user._count.recipes,
    favoritesCount: user._count.favorites,
    followersCount: user._count.followers,
    followingCount: user._count.following,
  });
};

export const getUserById = async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      avatar: true,
      _count: {
        select: {
          recipes: true,
          followers: true,
        },
      },
    },
  });
  if (!user) {
    throw new HttpError(404, 'User not found');
  }

  res.status(200).json({
    id: user.id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    recipesCount: user._count.recipes,
    followersCount: user._count.followers,
  });
};

export const updateAvatar = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Not authorized');
  }
  if (!req.file) {
    throw new HttpError(400, 'Avatar file is required');
  }
  const id = req.user.sub;
  const currentUser = await prisma.user.findUnique({
    where: { id },
    select: { avatar: true },
  });
  if (!currentUser) {
    throw new HttpError(404, 'User not found');
  }

  const newAvatar = await uploadToCloudinary(req.file.path, id);

  const updatedUser = await prisma.user.update({
    where: { id },
    data: { avatar: newAvatar },
    select: { avatar: true },
  });

  if (currentUser.avatar || currentUser.avatar !== newAvatar) {
    await deleteFromCloudinary(currentUser.avatar);
  }

  res.status(200).json({ avatar: updatedUser.avatar });
};

export const getUserFollowers = async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const query: PaginationQuery = res.locals.query;

  const existingUser = await prisma.user.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existingUser) {
    throw new HttpError(404, 'User not found');
  }

  const [followers, total] = await prisma.$transaction([
    prisma.userFollower.findMany({
      where: { followingId: id },
      skip: getSkip(query),
      take: query.limit,
      orderBy: { createdAt: 'desc' },
      select: {
        follower: {
          select: {
            id: true,
            name: true,
            avatar: true,
            _count: {
              select: {
                recipes: true,
              },
            },
            recipes: {
              take: 4,
              orderBy: { createdAt: 'desc' },
              select: {
                id: true,
                title: true,
                thumb: true,
              },
            },
          },
        },
      },
    }),
    prisma.userFollower.count({ where: { followingId: id } }),
  ]);

  res.status(200).json({
    data: followers.map(({ follower }) => ({
      id: follower.id,
      name: follower.name,
      avatar: follower.avatar,
      recipesCount: follower._count.recipes,
      recipes: follower.recipes,
    })),
    pagination: countPagination(total, query),
  });
};

export const getUserFollowing = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Not authorized');
  }

  const id = req.user.sub;
  const query: PaginationQuery = res.locals.query;

  const [following, total] = await prisma.$transaction([
    prisma.userFollower.findMany({
      where: { followerId: id },
      skip: getSkip(query),
      take: query.limit,
      orderBy: { createdAt: 'desc' },
      select: {
        following: {
          select: {
            id: true,
            name: true,
            avatar: true,
            _count: {
              select: {
                recipes: true,
              },
            },
            recipes: {
              take: 4,
              orderBy: { createdAt: 'desc' },
              select: {
                id: true,
                title: true,
                thumb: true,
              },
            },
          },
        },
      },
    }),
    prisma.userFollower.count({ where: { followerId: id } }),
  ]);

  res.status(200).json({
    data: following.map(({ following }) => ({
      id: following.id,
      name: following.name,
      avatar: following.avatar,
      recipesCount: following._count.recipes,
      recipes: following.recipes,
    })),
    pagination: countPagination(total, query),
  });
};

export const followUser = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Not authorized');
  }

  const followerId = req.user.sub;
  const followingId = req.params.id as string;

  if (followerId === followingId) {
    throw new HttpError(400, 'You cannot follow yourself');
  }

  const followingUser = await prisma.user.findUnique({
    where: { id: followingId },
    select: { id: true },
  });
  if (!followingUser) {
    throw new HttpError(404, 'User not found');
  }

  const existingFollow = await prisma.userFollower.findUnique({
    where: { followerId_followingId: { followerId, followingId } },
  });
  if (existingFollow) {
    throw new HttpError(409, 'Already following this user');
  }

  await prisma.userFollower.create({
    data: { followerId, followingId },
  });

  res.status(200).json({ message: 'Followed successfully' });
};

export const unfollowUser = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Not authorized');
  }

  const followerId = req.user.sub;
  const followingId = req.params.id as string;

  if (followerId === followingId) {
    throw new HttpError(400, 'You cannot unfollow yourself');
  }

  const existingFollow = await prisma.userFollower.findUnique({
    where: { followerId_followingId: { followerId, followingId } },
  });
  if (!existingFollow) {
    throw new HttpError(404, 'Follow relation not found');
  }

  await prisma.userFollower.delete({
    where: { followerId_followingId: { followerId, followingId } },
  });

  res.status(204).end();
};
