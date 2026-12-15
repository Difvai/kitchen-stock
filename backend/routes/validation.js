import { ApiError } from '../app.js';

const maxPrismaInt = 2_147_483_647;

export function requirePositiveInt(value, field) {
  if (!Number.isInteger(value) || value < 1 || value > maxPrismaInt) {
    throw new ApiError(400, 'INVALID_INPUT', `${field} должно быть положительным целым числом`);
  }
}
export function requireCalendarDate(value, field) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiError(400, 'INVALID_INPUT', `${field}: ожидается дата в формате YYYY-MM-DD`);
  }

  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new ApiError(400, 'INVALID_INPUT', `${field}: такой даты нет в календаре`);
  }
}
