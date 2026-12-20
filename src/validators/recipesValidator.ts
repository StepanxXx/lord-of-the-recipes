import { z } from 'zod';
import { paginationKeys } from '../helpers/pagination.js';

const queryIdFilter = z
  .string()
  .trim()
  .transform(value => value || undefined)
  .optional();

export const recipesQuerySchema = z.strictObject({
  ...paginationKeys,
  category: queryIdFilter,
  ingredient: queryIdFilter,
  area: queryIdFilter,
  owner: queryIdFilter,
});

export type RecipesQuery = z.infer<typeof recipesQuerySchema>;

export const favoriteIdsQuerySchema = z.object({
  ids: z
    .string()
    .transform(value =>
      value
        .split(',')
        .map(id => id.trim())
        .filter(Boolean),
    )
    .optional(),
});

const recipeIngredientSchema = z.strictObject({
  id: z.string().trim().min(1),
  measure: z.string().trim().min(1).max(100),
});

export type RecipeIngredientInput = z.infer<typeof recipeIngredientSchema>;

// Multipart form fields arrive as strings, so ingredients come in as a JSON-encoded array.
const parseJsonString = (value: unknown) => {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

export const createRecipeSchema = z.strictObject({
  title: z.string().trim().min(1).max(255),
  description: z.string().trim().min(1).max(200),
  instructions: z.string().trim().min(1).max(1000),
  time: z.coerce.number().int().min(1),
  category: z.string().trim().min(1),
  area: z.string().trim().min(1),
  ingredients: z.preprocess(
    parseJsonString,
    z
      .array(recipeIngredientSchema)
      .min(1)
      .refine(items => new Set(items.map(item => item.id)).size === items.length, {
        error: 'must not contain duplicate ingredient ids',
      }),
  ),
});

export type CreateRecipeBody = z.infer<typeof createRecipeSchema>;
