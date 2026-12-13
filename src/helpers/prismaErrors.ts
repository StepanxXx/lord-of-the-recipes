import { Prisma } from '../generated/prisma/client.js';

// P2002 - unique constraint failed, P2003 - foreign key constraint failed, P2025 - record not found
export const isPrismaError = (error: unknown, code: string) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
