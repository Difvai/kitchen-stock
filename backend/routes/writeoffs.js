import express from 'express';
import { ApiError, requireJsonObject } from '../app.js';
import { toOperationResponse } from './operation-response.js';
import { requirePositiveInt } from './validation.js';

export function createWriteoffsRouter({ createWriteoff }) {
  const router = express.Router();

  router.post('/writeoffs', requireJsonObject, async (req, res) => {
    const { batchId, quantity, reason, employeeId } = req.body;

    requirePositiveInt(batchId, 'batchId');
    requirePositiveInt(quantity, 'quantity');
    requirePositiveInt(employeeId, 'employeeId');

    if (typeof reason !== 'string' || reason.trim() === '') {
      throw new ApiError(400, 'INVALID_INPUT', 'Укажите причину списания');
    }

    const operation = await createWriteoff({
      batchId,
      quantity,
      reason: reason.trim(),
      employeeId
    });

    res.status(201).json(toOperationResponse(operation));
  });

  return router;
}