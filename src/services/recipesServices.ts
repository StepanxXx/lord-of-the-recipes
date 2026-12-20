import type { Prisma } from '../generated/prisma/client.js';
import prisma from '../config/prisma.js';
import type { RecipesQuery, CreateRecipeBody } from '../validators/recipesValidator.js';
import { getSkip, countPagination, PaginationQuery } from '../helpers/pagination.js';
import { isPrismaError } from '../helpers/prismaErrors.js';

const recipeCardSelect = {
  id: true,
  title: true,
  description: true,
  thumb: true,
  owner: { select: { id: true, name: true, avatar: true } },
} satisfies Prisma.RecipeSelect;

const recipeDetailsSelect = {
  ...recipeCardSelect,
  category: { select: { id: true, name: true } },
  area: { select: { id: true, name: true } },
  time: true,
  instructions: true,
  ingredients: {
    select: {
      measure: true,
      ingredient: { select: { id: true, name: true, img: true } },
    },
  },
} satisfies Prisma.RecipeSelect;

export const listRecipes = async (query: RecipesQuery) => {
  const { category, area, ingredient, owner, limit } = query;
  const where: Prisma.RecipeWhereInput = {
    categoryId: category,
    areaId: area,
    ownerId: owner,
    ingredients: ingredient ? { some: { ingredientId: ingredient } } : undefined,
  };

  const [total, data] = await Promise.all([
    prisma.recipe.count({ where }),
    prisma.recipe.findMany({
      where,
      select: recipeCardSelect,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: getSkip(query),
      take: limit,
    }),
  ]);
  return { data, pagination: countPagination(total, query) };
};

export const findRecipeById = (id: string) =>
  prisma.recipe.findUnique({
    where: { id },
    select: recipeDetailsSelect,
  });
const POPULAR_LIMIT = 4;

export const listPopularRecipes = () =>
  prisma.recipe.findMany({
    select: recipeCardSelect,
    orderBy: [{ favoritedBy: { _count: 'desc' } }, { createdAt: 'desc' }, { id: 'asc' }],
    take: POPULAR_LIMIT,
  });

export const recipeExists = async (id: string) => {
  const recipe = await prisma.recipe.findUnique({ where: { id }, select: { id: true } });
  return recipe !== null;
};

export const addFavorite = async (userId: string, recipeId: string) => {
  try {
    await prisma.userFavorite.create({ data: { userId, recipeId } });
    return true;
  } catch (error) {
    if (isPrismaError(error, 'P2002')) return false;
    throw error;
  }
};

export const removeFavorite = async (userId: string, recipeId: string) => {
  const { count } = await prisma.userFavorite.deleteMany({ where: { userId, recipeId } });
  return count > 0;
};

export const listFavoriteRecipes = async (userId: string, pagination: PaginationQuery) => {
  const where = { userId };

  const [total, favorites] = await Promise.all([
    prisma.userFavorite.count({ where }),
    prisma.userFavorite.findMany({
      where,
      select: { recipe: { select: recipeCardSelect } },
      orderBy: [{ createdAt: 'desc' }, { recipeId: 'asc' }],
      skip: getSkip(pagination),
      take: pagination.limit,
    }),
  ]);

  return {
    data: favorites.map(f => f.recipe),
    pagination: countPagination(total, pagination),
  };
};

export const listFavoriteRecipeIds = async (userId: string, ids?: string[]) => {
  const favorites = await prisma.userFavorite.findMany({
    where: { userId, recipeId: ids === undefined ? undefined : { in: ids } },
    select: { recipeId: true },
  });
  return favorites.map(({ recipeId }) => recipeId);
};

export const listOwnRecipes = async (ownerId: string, pagination: PaginationQuery) =>
  listRecipes({ ...pagination, owner: ownerId });

export const findRecipeOwnerAndThumb = (id: string) =>
  prisma.recipe.findUnique({
    where: { id },
    select: { ownerId: true, thumb: true },
  });

export const deleteOwnRecipe = async (id: string, ownerId: string) => {
  const { count } = await prisma.recipe.deleteMany({ where: { id, ownerId } });
  return count > 0;
};

export const findUnknownRefs = async ({ category, area, ingredients }: CreateRecipeBody) => {
  const ingredientIds = ingredients.map(ingredient => ingredient.id);
  const [categories, areas, knownIngredients] = await Promise.all([
    prisma.category.count({ where: { id: category } }),
    prisma.area.count({ where: { id: area } }),
    prisma.ingredient.count({ where: { id: { in: ingredientIds } } }),
  ]);
  const unknown: string[] = [];
  if (!categories) unknown.push('category');
  if (!areas) unknown.push('area');
  if (knownIngredients !== ingredientIds.length) unknown.push('ingredients');
  return unknown;
};

export const createRecipe = (ownerId: string, body: CreateRecipeBody, thumb: string) => {
  const { title, description, instructions, time, category, area, ingredients } = body;
  return prisma.recipe.create({
    data: {
      title,
      description,
      instructions,
      time,
      thumb,
      ownerId,
      categoryId: category,
      areaId: area,
      ingredients: {
        create: ingredients.map(({ id, measure }) => ({ ingredientId: id, measure })),
      },
    },
    select: recipeDetailsSelect,
  });
};
