import express from 'express';
import { ApiError, parseId } from '../app.js';
import { toOperationResponse } from './operation-response.js';
import { requirePositiveInt } from './validation.js';

const operationTypes = ['delivery', 'cook', 'writeoff'];

export function createOperationsRouter({ listOperations }) {
  const router = express.Router();

  router.get('/operations', async (req, res) => {
    const { employeeId, type } = req.query;
    const where = {};

    if (employeeId !== undefined) {
      where.employeeId = parseId(employeeId);
      requirePositiveInt(where.employeeId, 'employeeId');
    }

    if (type !== undefined) {
      if (!operationTypes.includes(type)) {
        throw new ApiError(400, 'INVALID_INPUT', 'Неизвестный тип операции');
      }
      where.type = type;
    }

    const operations = await listOperations(where);
    res.json(operations.map(toOperationResponse));
  });

  return router;
}