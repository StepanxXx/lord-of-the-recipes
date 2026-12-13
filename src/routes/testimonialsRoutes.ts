import { Router } from 'express';

import { getTestimonials } from '../controllers/testimonialsControllers.js';
import ctrlWrapper from '../helpers/ctrlWrapper.js';

const testimonialsRouter = Router();

/**
 * @openapi
 * /testimonials:
 *   get:
 *     summary: Get all testimonials
 *     tags: [Testimonials]
 *     responses:
 *       200:
 *         description: List of testimonials with author
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: string
 *                     example: 647495d0c825f1570b04182f
 *                   testimonial:
 *                     type: string
 *                     example: Found a proper rabbit stew recipe here. Even Gollum would approve.
 *                   owner:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                         example: 64c8d958249fae54bae90bb7
 *                       name:
 *                         type: string
 *                         example: Samwise Gamgee
 *                       avatar:
 *                         type: string
 *                         nullable: true
 *                         example: null
 */
testimonialsRouter.get('/', ctrlWrapper(getTestimonials));

export default testimonialsRouter;
