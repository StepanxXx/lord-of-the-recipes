import type { Request, Response } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import prisma from '../config/prisma.js';
import HttpError from '../helpers/HttpError.js';

const generateToken = (userId: string): string => {
  const expiresIn = process.env.JWT_EXPIRES_IN as SignOptions['expiresIn'];

  return jwt.sign({ sub: userId }, process.env.JWT_SECRET!, { expiresIn });
};

export const register = async (req: Request, res: Response) => {
  const { name, email, password } = req.body;

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });
  if (existingUser) {
    throw new HttpError(409, 'Email in use');
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const newUser = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
    },
  });

  const token = generateToken(newUser.id);

  await prisma.user.update({
    where: { id: newUser.id },
    data: { token },
  });

  res.status(201).json({
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      avatar: newUser.avatar,
    },
    token,
  });
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({
    where: { email },
  });
  if (!user || !user.password) {
    throw new HttpError(401, 'Invalid credentials');
  }

  const isPasswordValid = await bcrypt.compare(password, user.password!);
  if (!isPasswordValid) {
    throw new HttpError(401, 'Invalid credentials');
  }

  const token = generateToken(user.id);

  await prisma.user.update({
    where: { id: user.id },
    data: { token },
  });

  res.status(200).json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
    },
    token,
  });
};

export const logout = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Not authorized');
  }

  await prisma.user.update({
    where: { id: req.user.sub },
    data: { token: null },
  });

  res.status(204).end();
};
