import { ApiError } from '../app.js';

const maxPrismaInt = 2_147_483_647;

export function requirePositiveInt(value, field) {
  if (!Number.isInteger(value) || value < 1 || value > maxPrismaInt) {
    throw new ApiError(400, 'INVALID_INPUT', `${field} должно быть положительным целым числом`);
  }
}