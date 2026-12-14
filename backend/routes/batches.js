import express from 'express';
import { getBatchStatus } from '../services/batch-status.js';

export function createBatchesRouter({ listBatches }) {
  const router = express.Router();

  router.get('/batches', async (req, res) => {
    const batches = await listBatches();
    res.json(batches.map(batch => ({
      ...batch,
      status: getBatchStatus(batch.expiryDate)
    })));
  });

  return router;
}