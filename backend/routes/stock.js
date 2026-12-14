import express from 'express';
import { getBatchStatus, getWarehouseToday } from '../services/batch-status.js';

export function createStockRouter({ listProductsWithBatches }) {
  const router = express.Router();

  router.get('/stock', async (req, res) => {
    const today = getWarehouseToday();
    const products = await listProductsWithBatches();

    const stock = products.map(({ id, name, unit, batches }) => {
      let totalQuantity = 0;
      let expiredQuantity = 0;

      for (const batch of batches) {
        totalQuantity += batch.quantityRemaining;
        if (getBatchStatus(batch.expiryDate, today) === 'expired') {
          expiredQuantity += batch.quantityRemaining;
        }
      }

      return {
        productId: id,
        name,
        unit,
        totalQuantity,
        availableQuantity: totalQuantity - expiredQuantity,
        expiredQuantity
      };
    });

    res.json(stock);
  });

  return router;
}