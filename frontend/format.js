const number = new Intl.NumberFormat('ru-RU');
const plural = new Intl.PluralRules('ru-RU');
const units = { g: 'г', ml: 'мл', pcs: 'шт.' };
const shortDate = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'short', timeZone: 'UTC' });
const longDate = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export function unitLabel(unit) {
  return units[unit];
}

export function quantity(value, unit) {
  return [number.format(value), unitLabel(unit)].filter(Boolean).join(' ');
}

export function counted(value, one, few, many) {
  const forms = { one, few, many };
  return number.format(value) + ' ' + (forms[plural.select(value)] ?? many);
}

export function calendarDate(isoDate, full = false) {
  const date = new Date(isoDate + 'T00:00:00Z');
  return (full ? longDate : shortDate).format(date);
}
