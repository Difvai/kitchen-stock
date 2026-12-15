import express from 'express';
import { ApiError, requireJsonObject } from '../app.js';
import { getBatchStatus } from '../services/batch-status.js';

import { requireCalendarDate, requirePositiveInt } from './validation.js';

export function createDeliveriesRouter({ createDelivery }) {
  const router = express.Router();

  router.post('/deliveries', requireJsonObject, async (req, res) => {
    const { productId, quantity, receivedDate, expiryDate, employeeId } = req.body;

    requirePositiveInt(productId, 'productId');
    requirePositiveInt(quantity, 'quantity');
    requirePositiveInt(employeeId, 'employeeId');
    requireCalendarDate(receivedDate, 'receivedDate');
    requireCalendarDate(expiryDate, 'expiryDate');

    if (expiryDate < receivedDate) {
      throw new ApiError(400, 'INVALID_INPUT', 'Срок годности раньше даты поступления');
    }

    const batch = await createDelivery({ productId, quantity, receivedDate, expiryDate, employeeId });
        res.status(201).json({ ...batch, status: getBatchStatus(batch.expiryDate) });
  });

  return router;
}