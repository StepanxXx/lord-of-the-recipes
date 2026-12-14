import { z } from 'zod';

export const userIdParamSchema = z.strictObject({
  id: z
    .string()
    .trim()
    .regex(/^[a-z0-9]{20,32}$/, 'is not a valid user ID'),
});
