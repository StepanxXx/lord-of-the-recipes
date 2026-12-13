import { Router } from 'express';

import {
  addFavRecipe,
  addRecipe,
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
import authMiddleware from '../middlewares/authMiddleware.js';
import { paginationSchema } from '../helpers/pagination.js';
import validateBody from '../middlewares/validateBody.js';
import { upload } from '../middlewares/uploadMiddleware.js';
import handleUploadErrors from '../middlewares/handleUploadErrors.js';
import cleanupUploadedFile from '../middlewares/cleanupUploadedFile.js';
import { createRecipeSchema, recipesQuerySchema } from '../validators/recipesValidator.js';

const recipesRouter = Router();

/**
 * @openapi
 * tags:
 *   name: Recipes
 *   description: Recipes catalog, popular recipes, own recipes and favorites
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
 *     RecipeCardsPage:
 *       type: object
 *       properties:
 *         data:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/RecipeCard'
 *         pagination:
 *           $ref: '#/components/schemas/Pagination'
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         message:
 *           type: string
 *
 *   parameters:
 *     RecipeId:
 *       in: path
 *       name: id
 *       required: true
 *       schema:
 *         type: string
 *       example: 6462a8f74c3d0ddd28897fcd
 *     Page:
 *       in: query
 *       name: page
 *       schema:
 *         type: integer
 *         minimum: 1
 *         default: 1
 *     Limit:
 *       in: query
 *       name: limit
 *       schema:
 *         type: integer
 *         minimum: 1
 *         maximum: 100
 *         default: 12
 *
 *   responses:
 *     Unauthorized:
 *       description: Token is missing, invalid or expired, or the user has logged out
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ErrorResponse'
 *           example:
 *             message: Token not provided
 *     InvalidQuery:
 *       description: Invalid query parameters
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ErrorResponse'
 *           example:
 *             message: '"page" must be greater than or equal to 1'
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
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *     responses:
 *       200:
 *         description: One page of recipe cards and pagination info
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RecipeCardsPage'
 *       400:
 *         $ref: '#/components/responses/InvalidQuery'
 */
recipesRouter.get('/', validateQuery(recipesQuerySchema), ctrlWrapper(getRecipes));

/**
 * @openapi
 * /recipes:
 *   post:
 *     summary: Create a recipe
 *     description: >-
 *       The author is the logged-in user. Category, area and ingredient ids must exist
 *       (see /categories, /areas, /ingredients). The image is uploaded to Cloudinary.
 *     tags: [Recipes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [title, description, instructions, time, category, area, ingredients, thumb]
 *             properties:
 *               title:
 *                 type: string
 *                 maxLength: 255
 *                 example: Battenberg Cake
 *               description:
 *                 type: string
 *                 maxLength: 200
 *                 example: A classic British cake made with almond sponge cake and covered with marzipan.
 *               instructions:
 *                 type: string
 *                 maxLength: 1000
 *                 example: Heat oven to 180C/160C fan/gas 4 and line the base and sides of a 20cm square tin...
 *               time:
 *                 type: integer
 *                 minimum: 1
 *                 description: Cooking time in minutes
 *                 example: 60
 *               category:
 *                 type: string
 *                 description: Category id
 *                 example: 6462a6cd4c3d0ddd28897f8f
 *               area:
 *                 type: string
 *                 description: Area id
 *                 example: 6462a6f04c3d0ddd28897fa1
 *               ingredients:
 *                 type: string
 *                 description: JSON array of { id, measure }; at least one, ingredient ids must not repeat
 *                 example: '[{"id":"640c2dd963a319ea671e367e","measure":"175g"}]'
 *               thumb:
 *                 type: string
 *                 format: binary
 *                 description: Recipe image, up to 5 MB
 *     responses:
 *       201:
 *         description: Created recipe
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RecipeDetails'
 *       400:
 *         description: Invalid body, unknown ids, or a missing or non-image file
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               message: Unknown category
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       413:
 *         description: Recipe image exceeds the 5 MiB limit
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               message: File is too large
 *       502:
 *         description: Image service failed to upload the recipe image
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               message: Image upload failed
 */
recipesRouter.post(
  '/',
  authMiddleware,
  upload.single('thumb'),
  cleanupUploadedFile,
  validateBody(createRecipeSchema),
  ctrlWrapper(addRecipe),
  handleUploadErrors,
);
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

/**
 * @openapi
 * /recipes/favorites:
 *   get:
 *     summary: Get favorite recipes of the logged-in user
 *     description: Recipes added to favorites most recently come first.
 *     tags: [Recipes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *     responses:
 *       200:
 *         description: One page of favorite recipe cards and pagination info
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RecipeCardsPage'
 *       400:
 *         $ref: '#/components/responses/InvalidQuery'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
recipesRouter.get(
  '/favorites',
  authMiddleware,
  validateQuery(paginationSchema),
  ctrlWrapper(getFavRecipes),
);

/**
 * @openapi
 * /recipes/own:
 *   get:
 *     summary: Get recipes of the logged-in user
 *     description: Newest first. The author is taken from the token, so there is no owner parameter.
 *     tags: [Recipes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *     responses:
 *       200:
 *         description: One page of own recipe cards and pagination info
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RecipeCardsPage'
 *       400:
 *         $ref: '#/components/responses/InvalidQuery'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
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
 *       - $ref: '#/components/parameters/RecipeId'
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

/**
 * @openapi
 * /recipes/{id}:
 *   delete:
 *     summary: Delete own recipe
 *     description: Only the author can delete a recipe. Its ingredients, favorites and Cloudinary image are removed too.
 *     tags: [Recipes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/RecipeId'
 *     responses:
 *       204:
 *         description: Recipe deleted
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: The recipe belongs to another user
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               message: You can delete only your own recipes
 *       404:
 *         description: Recipe not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               message: Recipe not found
 */
recipesRouter.delete('/:id', authMiddleware, ctrlWrapper(deleteRecipe));

/**
 * @openapi
 * /recipes/{id}/favorites:
 *   post:
 *     summary: Add a recipe to favorites
 *     tags: [Recipes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/RecipeId'
 *     responses:
 *       201:
 *         description: Recipe added to favorites
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 recipeId:
 *                   type: string
 *                   example: 6462a8f74c3d0ddd28897fcd
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: Recipe not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               message: Recipe not found
 *       409:
 *         description: Recipe is already in favorites
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               message: Recipe is already in favorites
 *   delete:
 *     summary: Remove a recipe from favorites
 *     tags: [Recipes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/RecipeId'
 *     responses:
 *       204:
 *         description: Recipe removed from favorites
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: Recipe is not in favorites
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               message: Recipe is not in favorites
 */
recipesRouter.post('/:id/favorites', authMiddleware, ctrlWrapper(addFavRecipe));
recipesRouter.delete('/:id/favorites', authMiddleware, ctrlWrapper(removeFromFavRecipes));

export default recipesRouter;
