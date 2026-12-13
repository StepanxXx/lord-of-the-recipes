import { Router } from 'express';

import {
  addFavRecipe,
  getFavRecipes,
  getOwnRecipes,
  getPopularRecipes,
  getRecipeById,
  getRecipes,
  removeFromFavRecipes,
  deleteRecipe,
} from '../controllers/recipesControllers.js';
import ctrlWrapper from '../helpers/ctrlWrapper.js';
import validateQuery from '../middlewares/validateQuery.js';
import { recipesQuerySchema } from '../validators/recipesValidator.js';
import authMiddleware from '../middlewares/authMiddleware.js';
import { paginationSchema } from '../helpers/pagination.js';

const recipesRouter = Router();

/**
 * @openapi
 * tags:
 *   name: Recipes
 *   description: Recipes catalog with filters, pagination and popular recipes
 *
 * components:
 *   schemas:
 *     RecipeOwner:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           example: 64c8d958249fae54bae90bb9
 *         name:
 *           type: string
 *           example: GoIT
 *         avatar:
 *           type: string
 *           nullable: true
 *           example: null
 *     RecipeCard:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           example: 6462a8f74c3d0ddd28897fcd
 *         title:
 *           type: string
 *           example: Battenberg Cake
 *         description:
 *           type: string
 *           nullable: true
 *           example: A classic British cake made with almond sponge cake and covered with marzipan.
 *         thumb:
 *           type: string
 *           nullable: true
 *           example: https://ftp.goit.study/img/so-yummy/preview/Battenberg%20Cake.jpg
 *         owner:
 *           $ref: '#/components/schemas/RecipeOwner'
 *     RecipeDetails:
 *       allOf:
 *         - $ref: '#/components/schemas/RecipeCard'
 *         - type: object
 *           properties:
 *             instructions:
 *               type: string
 *               nullable: true
 *               example: Heat oven to 180C/160C fan/gas 4 and line the base and sides of a 20cm square tin...
 *             time:
 *               type: integer
 *               nullable: true
 *               description: Cooking time in minutes
 *               example: 60
 *             category:
 *               type: object
 *               nullable: true
 *               properties:
 *                 id:
 *                   type: string
 *                   example: 6462a6cd4c3d0ddd28897f8f
 *                 name:
 *                   type: string
 *                   example: Dessert
 *             area:
 *               type: object
 *               nullable: true
 *               properties:
 *                 id:
 *                   type: string
 *                   example: 6462a6f04c3d0ddd28897fa1
 *                 name:
 *                   type: string
 *                   example: British
 *             ingredients:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   measure:
 *                     type: string
 *                     nullable: true
 *                     example: 175g
 *                   ingredient:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                         example: 640c2dd963a319ea671e367e
 *                       name:
 *                         type: string
 *                         nullable: true
 *                         example: Butter
 *                       img:
 *                         type: string
 *                         nullable: true
 *                         example: https://ftp.goit.study/img/so-yummy/ingredients/640c2dd963a319ea671e367e.png
 *     Pagination:
 *       type: object
 *       properties:
 *         total:
 *           type: integer
 *           description: Recipes matching the filters, on all pages
 *           example: 285
 *         page:
 *           type: integer
 *           example: 1
 *         limit:
 *           type: integer
 *           example: 12
 *         totalPages:
 *           type: integer
 *           example: 24
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         message:
 *           type: string
 */

/**
 * @openapi
 * /recipes:
 *   get:
 *     summary: Get recipes with filters and pagination
 *     description: All filters are optional and combine with AND. Filter values are ids from /categories, /areas, /ingredients and user ids.
 *     tags: [Recipes]
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Category id, e.g. 6462a6cd4c3d0ddd28897f8f (Dessert)
 *       - in: query
 *         name: area
 *         schema:
 *           type: string
 *         description: Area id, e.g. 6462a6f04c3d0ddd28897fa1 (British)
 *       - in: query
 *         name: ingredient
 *         schema:
 *           type: string
 *         description: Ingredient id; returns recipes that contain it, e.g. 640c2dd963a319ea671e367e (Butter)
 *       - in: query
 *         name: owner
 *         schema:
 *           type: string
 *         description: Author (user) id; recipes of this user
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 12
 *     responses:
 *       200:
 *         description: One page of recipe cards and pagination info
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/RecipeCard'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *       400:
 *         description: Invalid query parameters
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               message: '"page" must be greater than or equal to 1'
 */
recipesRouter.get('/', validateQuery(recipesQuerySchema), ctrlWrapper(getRecipes));

/**
 * @openapi
 * /recipes/popular:
 *   get:
 *     summary: Get 4 popular recipes
 *     description: Ordered by how many users added the recipe to favorites; ties go to newer recipes, then by id.
 *     tags: [Recipes]
 *     responses:
 *       200:
 *         description: Up to 4 recipe cards
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               maxItems: 4
 *               items:
 *                 $ref: '#/components/schemas/RecipeCard'
 */

recipesRouter.get('/popular', ctrlWrapper(getPopularRecipes));
recipesRouter.get(
  '/favorites',
  authMiddleware,
  validateQuery(paginationSchema),
  ctrlWrapper(getFavRecipes),
);
recipesRouter.get(
  '/own',
  authMiddleware,
  validateQuery(paginationSchema),
  ctrlWrapper(getOwnRecipes),
);
/**
 * @openapi
 * /recipes/{id}:
 *   get:
 *     summary: Get recipe details
 *     description: Recipe with category, area, author and ingredients with measures and images.
 *     tags: [Recipes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         example: 6462a8f74c3d0ddd28897fcd
 *     responses:
 *       200:
 *         description: Recipe details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RecipeDetails'
 *       404:
 *         description: Recipe not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               message: Recipe not found
 */
recipesRouter.get('/:id', ctrlWrapper(getRecipeById));
recipesRouter.delete('/:id', authMiddleware, ctrlWrapper(deleteRecipe));
recipesRouter.post('/:id/favorites', authMiddleware, ctrlWrapper(addFavRecipe));
recipesRouter.delete('/:id/favorites', authMiddleware, ctrlWrapper(removeFromFavRecipes));

export default recipesRouter;
