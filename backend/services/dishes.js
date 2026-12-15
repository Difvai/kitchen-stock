import { ApiError } from '../app.js';
import { prisma } from '../db/client.js';
import { calculateDishAvailability, withDishAvailability } from '../domain/availability.js';
import { getWarehouseToday } from './batch-status.js';

const dishDetails = {
  ingredients: {
    orderBy: { productId: 'asc' },
    select: { productId: true, quantityPerPortion: true }
  }
};

export async function listDishes({ includeAvailability = false } = {}) {
  const dishes = prisma.dish.findMany({
    orderBy: { id: 'asc' },
    include: dishDetails
  });
  if (!includeAvailability) return dishes;

  const today = getWarehouseToday();
  const [recipes, batches] = await prisma.$transaction([
    dishes,
    prisma.batch.findMany({
      where: { quantityRemaining: { gt: 0 }, expiryDate: { gte: today } },
      select: { productId: true, expiryDate: true, quantityRemaining: true }
    })
  ]);
  return withDishAvailability(recipes, batches, today);
}

async function requireRecipeProducts(tx, ingredients) {
  const productIds = ingredients.map(({ productId }) => productId);
  const productCount = await tx.product.count({
    where: { id: { in: productIds } }
  });

  if (productCount !== productIds.length) {
    throw new ApiError(404, 'NOT_FOUND', 'Один из продуктов рецепта не найден');
  }
}

export function createDish({ name, description, ingredients, illustrationKey }) {
  return prisma.$transaction(async tx => {
    await requireRecipeProducts(tx, ingredients);

    return tx.dish.create({
      data: { name, description, illustrationKey, ingredients: { create: ingredients } },
      include: dishDetails
    });
  });
}

export function updateDish(id, { ingredients, ...fields }) {
  return prisma.$transaction(async tx => {
    const dish = await tx.dish.findUnique({
      where: { id },
      select: { id: true }
    });

    if (!dish) {
      throw new ApiError(404, 'NOT_FOUND', 'Блюдо не найдено');
    }

    if (ingredients !== undefined) {
      await requireRecipeProducts(tx, ingredients);
      await tx.recipeIngredient.deleteMany({ where: { dishId: id } });
      fields.ingredients = { create: ingredients };
    }

    return tx.dish.update({
      where: { id },
      data: fields,
      include: dishDetails
    });
  });
}
export function getDishAvailability(dishId) {
  return prisma.$transaction(async tx => {
    const dish = await tx.dish.findUnique({
      where: { id: dishId },
      include: dishDetails
    });

    if (!dish) {
      throw new ApiError(404, 'NOT_FOUND', 'Блюдо не найдено');
    }

    const batches = await tx.batch.findMany({
      where: { productId: { in: dish.ingredients.map(item => item.productId) } },
      select: { productId: true, expiryDate: true, quantityRemaining: true }
    });

    const availability = calculateDishAvailability(
      dish.ingredients,
      batches,
      getWarehouseToday()
    );

    if (availability === null) {
      throw new ApiError(400, 'INVALID_INPUT', 'У блюда нет ингредиентов');
    }

    return { dishId, ...availability };
  });
}
