import express from 'express';
import { ApiError, requireJsonObject } from '../app.js';

const productUnits = ['g', 'ml', 'pcs'];

export function createProductsRouter({ createProduct }) {
  const router = express.Router();

  router.post('/products', requireJsonObject, async (req, res) => {
    const { name, unit } = req.body;

    if (typeof name !== 'string' || name.trim() === '') {
      throw new ApiError(400, 'INVALID_INPUT', 'Укажите название продукта');
    }

    if (!productUnits.includes(unit)) {
      throw new ApiError(400, 'INVALID_INPUT', 'Единица измерения должна быть g, ml или pcs');
    }

    const product = await createProduct({ name: name.trim(), unit });
    res.status(201).json(product);
  });

  return router;
}