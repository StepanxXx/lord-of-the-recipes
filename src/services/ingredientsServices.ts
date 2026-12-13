import prisma from '../config/prisma.js';

export const getIngredients = () =>
  prisma.ingredient.findMany({
    select: { id: true, name: true, img: true, description: true },
    orderBy: { name: 'asc' },
  });
