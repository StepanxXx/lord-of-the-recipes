import { z } from 'zod';

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 100;

export const paginationKeys = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
};

export const paginationSchema = z.strictObject(paginationKeys);

export type PaginationQuery = z.infer<typeof paginationSchema>;

export function getSkip({ page, limit }: PaginationQuery): number {
  return (page - 1) * limit;
}

export function countPagination(total: number, { page, limit }: PaginationQuery) {
  return { total, page, limit, totalPages: Math.ceil(total / limit) };
}
