export const unitNames = { g: 'Граммы', ml: 'Миллилитры', pcs: 'Штуки' };

export const batchStatus = { valid: 'Годна', expiring: 'Истекает срок', expired: 'Просрочена' };

export function isPositiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

export function isCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return false;

  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}
