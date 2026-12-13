import prisma from '../config/prisma.js';

export const getAreas = () =>
  prisma.area.findMany({
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });
