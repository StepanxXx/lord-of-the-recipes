import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/helpers/uploadToCloudinary.js', () => ({
  RECIPE_IMAGE_UPLOAD: {
    folder: 'foodies/recipes',
    prefix: 'recipe',
    transformation: [],
  },
  uploadToCloudinary: vi.fn(
    async (_filePath: string, userId: string) =>
      `https://res.cloudinary.com/demo/image/upload/v1/foodies/recipes/recipe_${userId}_${Date.now()}.png`,
  ),
  deleteFromCloudinary: vi.fn(async () => {}),
}));

import app from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { deleteFromCloudinary } from '../src/helpers/uploadToCloudinary.js';

const TEST_PASSWORD = 'StrongPass123';
const VALID_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64',
);
const UPLOAD_DIR = path.join(os.tmpdir(), 'foodies-uploads');
const countTempFiles = () => (fs.existsSync(UPLOAD_DIR) ? fs.readdirSync(UPLOAD_DIR).length : 0);

const createdEmails: string[] = [];
const createdRecipeIds: string[] = [];

const registerUser = async (name: string, prefix: string) => {
  const email = `vitest-recipes-${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  createdEmails.push(email);
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password: TEST_PASSWORD });
  expect(res.status).toBe(201);
  return { user: res.body.user as { id: string }, token: res.body.accessToken as string };
};

describe('Public references, recipes, favorites, and own recipes lifecycle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterAll(async () => {
    if (createdRecipeIds.length) {
      await prisma.recipe.deleteMany({
        where: { id: { in: createdRecipeIds } },
      });
    }
    if (createdEmails.length) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
    }
    await prisma.$disconnect();
  });

  it('serves public reference endpoints, paginated recipes, popular recipes, and 404 for unknown recipe', async () => {
    const [categories, areas, ingredients, testimonials, popular, list, badQuery, missing] =
      await Promise.all([
        request(app).get('/api/categories'),
        request(app).get('/api/areas'),
        request(app).get('/api/ingredients'),
        request(app).get('/api/testimonials'),
        request(app).get('/api/recipes/popular'),
        request(app).get('/api/recipes?page=1&limit=5'),
        request(app).get('/api/recipes?page=0&limit=101'),
        request(app).get('/api/recipes/non-existing-recipe-id'),
      ]);

    expect(categories.status).toBe(200);
    expect(Array.isArray(categories.body)).toBe(true);
    expect(areas.status).toBe(200);
    expect(Array.isArray(areas.body)).toBe(true);
    expect(ingredients.status).toBe(200);
    expect(Array.isArray(ingredients.body)).toBe(true);
    expect(testimonials.status).toBe(200);
    expect(Array.isArray(testimonials.body)).toBe(true);
    expect(popular.status).toBe(200);
    expect(popular.body.length).toBeLessThanOrEqual(4);
    expect(list.status).toBe(200);
    expect(list.body).toHaveProperty('data');
    expect(list.body).toHaveProperty('pagination');
    expect(badQuery.status).toBe(400);
    expect(missing.status).toBe(404);
  });

  it('handles own recipes creation, validation, ownership, favorites isolation, and cleanup', async () => {
    const tempBefore = countTempFiles();
    const owner = await registerUser('Recipe Owner', 'owner');
    const other = await registerUser('Other User', 'other');

    const [category, area, ingredient] = await Promise.all([
      prisma.category.findFirst({ select: { id: true } }),
      prisma.area.findFirst({ select: { id: true } }),
      prisma.ingredient.findFirst({ select: { id: true } }),
    ]);
    expect(category && area && ingredient).toBeTruthy();

    // Unauthenticated create -> 401
    const unauth = await request(app).post('/api/recipes');
    expect(unauth.status).toBe(401);

    // Missing image -> 400
    const missingImg = await request(app)
      .post('/api/recipes')
      .set('Authorization', `Bearer ${owner.token}`)
      .field('title', 'No Image Recipe')
      .field('description', 'Short description')
      .field('instructions', 'Cook it')
      .field('time', '15')
      .field('category', category!.id)
      .field('area', area!.id)
      .field('ingredients', JSON.stringify([{ id: ingredient!.id, measure: '100g' }]));
    expect(missingImg.status).toBe(400);

    // Invalid body with file -> 400 and no temp file leak
    const invalidBody = await request(app)
      .post('/api/recipes')
      .set('Authorization', `Bearer ${owner.token}`)
      .field('title', '')
      .attach('thumb', VALID_PNG, { filename: 'invalid.png', contentType: 'image/png' });
    expect(invalidBody.status).toBe(400);
    expect(countTempFiles()).toBe(tempBefore);

    // Unknown references -> 400 and no temp file leak
    const unknownRefs = await request(app)
      .post('/api/recipes')
      .set('Authorization', `Bearer ${owner.token}`)
      .field('title', 'Bad Refs')
      .field('description', 'Desc')
      .field('instructions', 'Inst')
      .field('time', '20')
      .field('category', 'unknown-cat')
      .field('area', 'unknown-area')
      .field('ingredients', JSON.stringify([{ id: 'unknown-ing', measure: '50g' }]))
      .attach('thumb', VALID_PNG, { filename: 'refs.png', contentType: 'image/png' });
    expect(unknownRefs.status).toBe(400);
    expect(countTempFiles()).toBe(tempBefore);

    // Valid multipart create -> 201
    const createdRes = await request(app)
      .post('/api/recipes')
      .set('Authorization', `Bearer ${owner.token}`)
      .field('title', 'Vitest Integration Recipe')
      .field('description', 'Tested recipe description')
      .field('instructions', 'Mix and bake for 25 minutes')
      .field('time', '25')
      .field('category', category!.id)
      .field('area', area!.id)
      .field('ingredients', JSON.stringify([{ id: ingredient!.id, measure: '150g' }]))
      .attach('thumb', VALID_PNG, { filename: 'recipe.png', contentType: 'image/png' });

    expect(createdRes.status).toBe(201);
    const recipeId = createdRes.body.id as string;
    const thumbUrl = createdRes.body.thumb as string;
    createdRecipeIds.push(recipeId);
    expect(createdRes.body.ingredients).toHaveLength(1);
    expect(countTempFiles()).toBe(tempBefore);

    // GET /recipes/:id returns details
    const detailsRes = await request(app).get(`/api/recipes/${recipeId}`);
    expect(detailsRes.status).toBe(200);
    expect(detailsRes.body.id).toBe(recipeId);

    // GET /recipes/own owner isolation
    const ownerList = await request(app)
      .get('/api/recipes/own?page=1&limit=10')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(ownerList.status).toBe(200);
    expect(ownerList.body.pagination.total).toBe(1);
    expect(ownerList.body.data[0].id).toBe(recipeId);

    const otherList = await request(app)
      .get('/api/recipes/own?page=1&limit=10')
      .set('Authorization', `Bearer ${other.token}`);
    expect(otherList.status).toBe(200);
    expect(otherList.body.pagination.total).toBe(0);

    // Favorites add, duplicate 409, isolation, remove 204, repeat 404
    const addFav = await request(app)
      .post(`/api/recipes/${recipeId}/favorites`)
      .set('Authorization', `Bearer ${other.token}`);
    expect(addFav.status).toBe(201);
    expect(addFav.body).toEqual({ recipeId });

    const dupFav = await request(app)
      .post(`/api/recipes/${recipeId}/favorites`)
      .set('Authorization', `Bearer ${other.token}`);
    expect(dupFav.status).toBe(409);

    const otherFavs = await request(app)
      .get('/api/recipes/favorites?page=1&limit=10')
      .set('Authorization', `Bearer ${other.token}`);
    expect(otherFavs.status).toBe(200);
    expect(otherFavs.body.data.map((r: { id: string }) => r.id)).toContain(recipeId);

    const ownerFavs = await request(app)
      .get('/api/recipes/favorites?page=1&limit=10')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(ownerFavs.status).toBe(200);
    expect(ownerFavs.body.data).toHaveLength(0);

    const favoriteIdsPath = '/api/recipes/favorites/ids';
    const [otherFavIds, ownerFavIds, missingToken, invalidToken] = await Promise.all([
      request(app)
        .get(`${favoriteIdsPath}?page=99&limit=invalid&unknown=true`)
        .set('Authorization', `Bearer ${other.token}`),
      request(app).get(favoriteIdsPath).set('Authorization', `Bearer ${owner.token}`),
      request(app).get(favoriteIdsPath),
      request(app).get(favoriteIdsPath).set('Authorization', 'Bearer invalid'),
    ]);
    expect(otherFavIds.status).toBe(200);
    expect(otherFavIds.body).toEqual([recipeId]);
    expect(ownerFavIds.status).toBe(200);
    expect(ownerFavIds.body).toEqual([]);
    expect(missingToken.status).toBe(401);
    expect(invalidToken.status).toBe(401);

    const removeFav = await request(app)
      .delete(`/api/recipes/${recipeId}/favorites`)
      .set('Authorization', `Bearer ${other.token}`);
    expect(removeFav.status).toBe(204);

    const removeFavAgain = await request(app)
      .delete(`/api/recipes/${recipeId}/favorites`)
      .set('Authorization', `Bearer ${other.token}`);
    expect(removeFavAgain.status).toBe(404);

    // Delete by non-owner -> 403
    const deleteOther = await request(app)
      .delete(`/api/recipes/${recipeId}`)
      .set('Authorization', `Bearer ${other.token}`);
    expect(deleteOther.status).toBe(403);

    // Delete by owner -> 204 + DB cascade + Cloudinary cleanup
    const deleteOwner = await request(app)
      .delete(`/api/recipes/${recipeId}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(deleteOwner.status).toBe(204);
    expect(deleteFromCloudinary).toHaveBeenCalledWith(thumbUrl);

    const remainingIngredients = await prisma.recipeIngredient.count({ where: { recipeId } });
    expect(remainingIngredients).toBe(0);

    // Repeat delete -> 404
    const deleteAgain = await request(app)
      .delete(`/api/recipes/${recipeId}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(deleteAgain.status).toBe(404);
  });
});
