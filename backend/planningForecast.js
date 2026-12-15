import { withDishAvailability } from './domain/availability.js';
import { warehouseDate } from '../shared/planning.js';

export function makeForecast(dishes, batches, deliveries, today, targetDate) {
  const incoming = deliveries.filter(delivery => !delivery.acceptedAt
    && warehouseDate(delivery.arrivesAt) <= targetDate);
  const extended = batches.concat(incoming.flatMap(delivery => delivery.items.map(item => ({
    productId: item.productId, expiryDate: item.expiryDate, quantityRemaining: item.quantity
  }))));
  const current = withDishAvailability(dishes, batches, today);
  const projected = withDishAvailability(dishes, extended, targetDate);
  return {
    today, targetDate, deliveryCount: incoming.length,
    dishes: current.flatMap((dish, index) => dish.availability ? [{
      id: dish.id, name: dish.name, illustrationKey: dish.illustrationKey,
      current: dish.availability.portions, projected: projected[index].availability.portions
    }] : [])
  };
}
