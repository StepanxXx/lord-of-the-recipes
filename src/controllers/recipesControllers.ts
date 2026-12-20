import type { Request, Response } from 'express';

import * as recipesService from '../services/recipesServices.js';
import type { CreateRecipeBody, RecipesQuery } from '../validators/recipesValidator.js';
import HttpError from '../helpers/HttpError.js';
import type { PaginationQuery } from '../helpers/pagination.js';
import {
  deleteFromCloudinary,
  RECIPE_IMAGE_UPLOAD,
  uploadToCloudinary,
} from '../helpers/uploadToCloudinary.js';

export const getRecipes = async (req: Request, res: Response) => {
  const query: RecipesQuery = res.locals.query;
  const result = await recipesService.listRecipes(query);

  res.json(result);
};

export const getRecipeById = async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const result = await recipesService.findRecipeById(id);
  if (!result) {
    throw new HttpError(404, 'Recipe not found');
  }

  res.json(result);
};

export const getPopularRecipes = async (req: Request, res: Response) => {
  const result = await recipesService.listPopularRecipes();
  res.json(result);
};

export const getFavRecipes = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Not authorized');
  }
  const pagination: PaginationQuery = res.locals.query;
  const result = await recipesService.listFavoriteRecipes(req.user.sub, pagination);
  res.json(result);
};

export const getFavRecipeIds = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Not authorized');
  }
  const ids = await recipesService.listFavoriteRecipeIds(req.user.sub, res.locals.query.ids);
  res.json(ids);
};

export const addFavRecipe = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Not authorized');
  }
  const recipeId = req.params.id as string;
  if (!(await recipesService.recipeExists(recipeId))) {
    throw new HttpError(404, 'Recipe not found');
  }
  const result = await recipesService.addFavorite(req.user.sub, recipeId);
  if (!result) {
    throw new HttpError(409, 'Recipe is already in favorites');
  }
  res.status(201).json({ recipeId });
};

export const removeFromFavRecipes = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Not authorized');
  }
  const result = await recipesService.removeFavorite(req.user.sub, req.params.id as string);
  if (!result) {
    throw new HttpError(404, 'Recipe is not in favorites');
  }
  res.status(204).end();
};

export const getOwnRecipes = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Not authorized');
  }
  const pagination: PaginationQuery = res.locals.query;
  const result = await recipesService.listOwnRecipes(req.user.sub, pagination);
  res.json(result);
};

export const deleteRecipe = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Not authorized');
  }
  const recipeId = req.params.id as string;
  const recipe = await recipesService.findRecipeOwnerAndThumb(recipeId);
  if (!recipe) {
    throw new HttpError(404, 'Recipe not found');
  }
  if (recipe.ownerId !== req.user.sub) {
    throw new HttpError(403, 'You can delete only your own recipes');
  }
  const result = await recipesService.deleteOwnRecipe(recipeId, req.user.sub);
  if (!result) {
    throw new HttpError(404, 'Recipe not found');
  }
  await deleteFromCloudinary(recipe.thumb);
  res.status(204).end();
};

export const addRecipe = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Not authorized');
  }
  if (!req.file) {
    throw new HttpError(400, 'Recipe image is required');
  }
  const body: CreateRecipeBody = req.body;
  const unknown = await recipesService.findUnknownRefs(body);
  if (unknown.length) {
    throw new HttpError(400, `Unknown ${unknown.join(', ')}`);
  }

  const thumb = await uploadToCloudinary(req.file.path, req.user.sub, RECIPE_IMAGE_UPLOAD);
  try {
    const recipe = await recipesService.createRecipe(req.user.sub, body, thumb);
    res.status(201).json(recipe);
  } catch (error) {
    await deleteFromCloudinary(thumb);
    throw error;
  }
};
