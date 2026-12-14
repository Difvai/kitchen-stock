import express from 'express';
import { requireJsonObject } from '../app.js';
import { toOperationResponse } from './operation-response.js';
import { requirePositiveInt } from './validation.js';

export function createCookingRouter({ cookDish }) {
  const router = express.Router();

  router.post('/cook', requireJsonObject, async (req, res) => {
    const { dishId, portions, employeeId } = req.body;

    requirePositiveInt(dishId, 'dishId');
    requirePositiveInt(portions, 'portions');
    requirePositiveInt(employeeId, 'employeeId');

    const operation = await cookDish({ dishId, portions, employeeId });
    res.status(201).json(toOperationResponse(operation));
  });

  return router;
}