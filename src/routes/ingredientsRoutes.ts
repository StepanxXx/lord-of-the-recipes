import { Router } from 'express';

import { getIngredients } from '../controllers/ingredientsControllers.js';
import ctrlWrapper from '../helpers/ctrlWrapper.js';

const ingredientsRouter = Router();

/**
 * @openapi
 * /ingredients:
 *   get:
 *     summary: Get all ingredients
 *     tags: [Ingredients]
 *     responses:
 *       200:
 *         description: List of ingredients
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: string
 *                     example: 640c2dd963a319ea671e3746
 *                   name:
 *                     type: string
 *                     nullable: true
 *                     example: Potatoes
 *                   description:
 *                     type: string
 *                     nullable: true
 *                     example: A starchy root vegetable that is commonly used in cooking and is a good source of carbohydrates, fiber, and vitamins.
 *                   img:
 *                     type: string
 *                     nullable: true
 *                     example: https://ftp.goit.study/img/so-yummy/ingredients/640c2dd963a319ea671e3746.png
 */
ingredientsRouter.get('/', ctrlWrapper(getIngredients));

export default ingredientsRouter;
