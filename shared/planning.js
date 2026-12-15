// Fixed illustrative routes. No carrier feed, geolocation, or real profiles.
export const routes = {
  north: { name: 'Северный склад', path: 'M 53 24 L 132 24 L 132 96 L 215 96' },
  east: { name: 'Восточный склад', path: 'M 350 31 L 285 31 L 285 96 L 215 96' },
  south: { name: 'Южный склад', path: 'M 321 170 L 179 170 L 179 96 L 215 96' }
};

export const demoCooks = [
  { key: 'alina', name: 'Алина Соколова', role: 'Горячий цех', rate: 850, from: 8, to: 17 },
  { key: 'timur', name: 'Тимур Беляев', role: 'Су-шеф', rate: 1100, from: 12, to: 23 },
  { key: 'vera', name: 'Вера Литвинова', role: 'Холодный цех', rate: 750, from: 7, to: 16 },
  { key: 'lev', name: 'Лев Миронов', role: 'Универсал', rate: 900, from: 14, to: 24 }
];

export function coversShift(cook, startHour, endHour) {
  return Number.isInteger(startHour) && Number.isInteger(endHour)
    && startHour < endHour && startHour >= cook.from && endHour <= cook.to;
}

export function warehouseDate(value = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(value);
}
