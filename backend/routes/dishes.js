import express from 'express';
import { ApiError, requireJsonObject, parseId } from '../app.js';
import { requirePositiveInt } from './validation.js';
import { dishIcons } from '../../shared/dishIcons.js';

function parseIllustration(key = null) {
  if (!dishIcons.some(icon => icon.key === key)) {
    throw new ApiError(400, 'INVALID_INPUT', 'Выберите иконку из списка');
  }
  return key;
}

function parseIngredients(ingredients) {
  if (!Array.isArray(ingredients)) {
    throw new ApiError(400, 'INVALID_INPUT', 'Ингредиенты должны быть массивом');
  }

  const seenProductIds = new Set();

  return ingredients.map(ingredient => {
    if (!ingredient || typeof ingredient !== 'object' || Array.isArray(ingredient)) {
      throw new ApiError(400, 'INVALID_INPUT', 'Укажите данные ингредиента');
    }

    const { productId, quantityPerPortion } = ingredient;
    requirePositiveInt(productId, 'productId');
    requirePositiveInt(quantityPerPortion, 'quantityPerPortion');

    if (seenProductIds.has(productId)) {
      throw new ApiError(400, 'INVALID_INPUT', 'Продукт повторяется в рецепте');
    }

    seenProductIds.add(productId);
    return { productId, quantityPerPortion };
  });
}

export function createDishesRouter({ listDishes, createDish, updateDish, getDishAvailability }) {
  const router = express.Router();

  router.get('/dishes', async (req, res) => {
    res.json(await listDishes({ includeAvailability: req.query.include === 'availability' }));
  });

  router.post('/dishes', requireJsonObject, async (req, res) => {
    const { name, description, ingredients } = req.body;

    if (typeof name !== 'string' || name.trim() === '') {
      throw new ApiError(400, 'INVALID_INPUT', 'Укажите название блюда');
    }

    if (typeof description !== 'string') {
      throw new ApiError(400, 'INVALID_INPUT', 'Описание должно быть строкой');
    }

    const dish = await createDish({
      name: name.trim(),
      description: description.trim(),
      illustrationKey: parseIllustration(req.body.illustrationKey),
      ingredients: parseIngredients(ingredients)
    });

    res.status(201).json(dish);
  });
  router.patch('/dishes/:id', requireJsonObject, async (req, res) => {
    const id = parseId(req.params.id);
    requirePositiveInt(id, 'id');
    const changes = {};

    if (Object.hasOwn(req.body, 'name')) {
      const { name } = req.body;
      if (typeof name !== 'string' || name.trim() === '') {
        throw new ApiError(400, 'INVALID_INPUT', 'Укажите название блюда');
      }
      changes.name = name.trim();
    }

    if (Object.hasOwn(req.body, 'description')) {
      const { description } = req.body;
      if (typeof description !== 'string') {
        throw new ApiError(400, 'INVALID_INPUT', 'Описание должно быть строкой');
      }
      changes.description = description.trim();
    }

    if (Object.hasOwn(req.body, 'illustrationKey')) {
      changes.illustrationKey = parseIllustration(req.body.illustrationKey);
    }

    if (Object.hasOwn(req.body, 'ingredients')) {
      changes.ingredients = parseIngredients(req.body.ingredients);
    }

    res.json(await updateDish(id, changes));
  });
  router.get('/dishes/:id/availability', async (req, res) => {
    const id = parseId(req.params.id);
    requirePositiveInt(id, 'id');
    res.json(await getDishAvailability(id));
  });
  return router;
}
