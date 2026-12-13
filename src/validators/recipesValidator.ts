import Joi from 'joi';
import { paginationKeys, type PaginationQuery } from '../helpers/pagination.js';

export interface RecipesQuery extends PaginationQuery {
  category?: string;
  ingredient?: string;
  area?: string;
  owner?: string;
}

const queryIdFilter = Joi.string().trim().empty('');

export const recipesQuerySchema = Joi.object<RecipesQuery, true>({
  ...paginationKeys,
  category: queryIdFilter,
  ingredient: queryIdFilter,
  area: queryIdFilter,
  owner: queryIdFilter,
});

export interface RecipeIngredientInput {
  id: string;
  measure: string;
}

const recipeIngredientSchema = Joi.object<RecipeIngredientInput, true>({
  id: Joi.string().trim().required(),
  measure: Joi.string().trim().max(100).required(),
});

export interface CreateRecipeBody {
  title: string;
  description: string;
  instructions: string;
  time: number;
  category: string;
  area: string;
  ingredients: RecipeIngredientInput[];
}

const JoiJson: Joi.Root = Joi.extend({
  type: 'array',
  base: Joi.array(),
  coerce: {
    from: 'string',
    method(value: string) {
      try {
        return { value: JSON.parse(value) };
      } catch {
        return { value };
      }
    },
  },
});

export const createRecipeSchema = Joi.object<CreateRecipeBody, true>({
  title: Joi.string().trim().max(255).required(),
  description: Joi.string().trim().max(200).required(),
  instructions: Joi.string().trim().max(1000).required(),
  time: Joi.number().integer().min(1).required(),
  category: Joi.string().trim().required(),
  area: Joi.string().trim().required(),
  ingredients: JoiJson.array().items(recipeIngredientSchema).min(1).unique('id').required(),
});
