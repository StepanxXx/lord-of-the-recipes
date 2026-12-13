import prisma from '../config/prisma.js';

export const getTestimonials = () =>
  prisma.testimonial.findMany({
    select: {
      id: true,
      testimonial: true,
      owner: { select: { id: true, name: true, avatar: true } },
    },
    orderBy: { id: 'asc' },
  });
