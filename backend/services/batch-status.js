const calendar = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Moscow',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});
export function getWarehouseToday() {
  return calendar.format(new Date());
}
export function getBatchStatus(expiryDate, today = calendar.format(new Date())) {
  const daysUntilExpiry = (Date.parse(expiryDate) - Date.parse(today)) / 86_400_000;

  if (daysUntilExpiry < 0) return 'expired';
  if (daysUntilExpiry <= 3) return 'expiring';
  return 'valid';
}