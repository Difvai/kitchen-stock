import express from 'express';
import { ApiError, parseId, requireJsonObject } from '../app.js';

const productUnits = ['g', 'ml', 'pcs'];

function parseProductName(name) {
  if (typeof name !== 'string' || name.trim() === '') {
    throw new ApiError(400, 'INVALID_INPUT', 'Укажите название продукта');
  }

  return name.trim();
}

export function createProductsRouter({ createProduct, listProducts, renameProduct }) {
  const router = express.Router();

  router.get('/products', async (req, res) => {
    res.json(await listProducts());
  });

  router.post('/products', requireJsonObject, async (req, res) => {
    const name = parseProductName(req.body.name);
    const { unit } = req.body;

    if (!productUnits.includes(unit)) {
      throw new ApiError(400, 'INVALID_INPUT', 'Единица измерения должна быть g, ml или pcs');
    }

    const product = await createProduct({ name, unit });
    res.status(201).json(product);
  });

  router.patch('/products/:id', requireJsonObject, async (req, res) => {
    const id = parseId(req.params.id);
    const name = parseProductName(req.body.name);
    const product = await renameProduct(id, name);

    if (!product) {
      throw new ApiError(404, 'NOT_FOUND', 'Продукт не найден');
    }

    res.json(product);
  });

  return router;
}