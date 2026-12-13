import { Router } from 'express';

import { getAreas } from '../controllers/areasControllers.js';
import ctrlWrapper from '../helpers/ctrlWrapper.js';

const areasRouter = Router();

/**
 * @openapi
 * /areas:
 *   get:
 *     summary: Get all areas
 *     tags: [Areas]
 *     responses:
 *       200:
 *         description: List of areas
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: string
 *                     example: 6462a6f04c3d0ddd28897f9b
 *                   name:
 *                     type: string
 *                     example: Ukrainian
 */
areasRouter.get('/', ctrlWrapper(getAreas));

export default areasRouter;
