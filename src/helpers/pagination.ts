import Joi from 'joi';

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 100;

export interface PaginationQuery {
  page: number;
  limit: number;
}

export const paginationKeys = {
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
};

export const paginationSchema = Joi.object<PaginationQuery, true>(paginationKeys);

export function getSkip({ page, limit }: PaginationQuery): number {
  return (page - 1) * limit;
}

export function countPagination(total: number, { page, limit }: PaginationQuery) {
  return { total, page, limit, totalPages: Math.ceil(total / limit) };
}
