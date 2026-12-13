/* eslint-disable no-console */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import prisma from '../config/prisma.js';

type Row = Record<string, string>;

const DATA_DIR = path.resolve(process.cwd(), 'data');

function readCsv(fileName: string): Row[] {
  const content = readFileSync(path.join(DATA_DIR, fileName), 'utf8');
  return parse(content, { columns: true, skip_empty_lines: true, bom: true }) as Row[];
}

const orNull = (value?: string) => (value && value.trim() !== '' ? value : null);

function lookupId(
  map: Map<string, string>,
  name: string | undefined,
  label: string,
  rowId: string,
) {
  if (!name || name.trim() === '') return null;
  const id = map.get(name);
  if (!id) throw new Error(`Recipe ${rowId}: unknown ${label} "${name}"`);
  return id;
}

async function main() {
  const areas = readCsv('1_areas.csv');
  const categories = readCsv('2_categories.csv');
  const ingredients = readCsv('3_ingredients.csv');
  const users = readCsv('4_users.csv');
  const testimonials = readCsv('5_testimonials.csv');
  const recipesCsv = readCsv('6_recipes.csv');
  const recipeIngredients = readCsv('7_recipe_ingredients.csv');

  await prisma.area.createMany({
    data: areas.map(r => ({ id: r.id, name: r.name })),
    skipDuplicates: true,
  });

  await prisma.category.createMany({
    data: categories.map(r => ({ id: r.id, name: r.name })),
    skipDuplicates: true,
  });

  await prisma.ingredient.createMany({
    data: ingredients.map(r => ({
      id: r.id,
      name: orNull(r.name),
      description: orNull(r.description),
      img: orNull(r.img),
    })),
    skipDuplicates: true,
  });

  await prisma.user.createMany({
    data: users.map(r => ({
      id: r.id,
      name: r.name,
      email: r.email,
      avatar: orNull(r.avatar),
    })),
    skipDuplicates: true,
  });

  await prisma.testimonial.createMany({
    data: testimonials.map(r => ({
      id: r.id,
      ownerId: r.owner_id,
      testimonial: r.testimonial,
    })),
    skipDuplicates: true,
  });

  const areaIdByName = new Map(areas.map(r => [r.name, r.id]));
  const categoryIdByName = new Map(categories.map(r => [r.name, r.id]));

  await prisma.recipe.createMany({
    data: recipesCsv.map(r => {
      const time = Number.parseInt(r.time, 10);
      return {
        id: r.id,
        title: r.title,
        categoryId: lookupId(categoryIdByName, r.category, 'category', r.id),
        areaId: lookupId(areaIdByName, r.area, 'area', r.id),
        instructions: orNull(r.instructions),
        description: orNull(r.description),
        thumb: orNull(r.thumb),
        preview: orNull(r.preview),
        time: Number.isNaN(time) ? null : time,
        ownerId: r.owner_id,
      };
    }),
    skipDuplicates: true,
  });

  await prisma.recipeIngredient.createMany({
    data: recipeIngredients.map(r => ({
      recipeId: r.recipe_id,
      ingredientId: r.ingredient_id,
      measure: orNull(r.measure),
    })),
    skipDuplicates: true,
  });

  const report: [string, number, number][] = [
    ['areas', areas.length, await prisma.area.count()],
    ['categories', categories.length, await prisma.category.count()],
    ['ingredients', ingredients.length, await prisma.ingredient.count()],
    ['users', users.length, await prisma.user.count()],
    ['testimonials', testimonials.length, await prisma.testimonial.count()],
    ['recipes', recipesCsv.length, await prisma.recipe.count()],
    ['recipe_ingredients', recipeIngredients.length, await prisma.recipeIngredient.count()],
  ];

  console.log('table                 csv     db');
  for (const [table, csv, db] of report) {
    console.log(`${table.padEnd(20)} ${String(csv).padStart(5)} ${String(db).padStart(6)}`);
  }
}

main()
  .catch(error => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
