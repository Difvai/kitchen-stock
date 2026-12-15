import { prisma } from '../db/client.js';
import { planFefo } from '../domain/fefo.js';
import { getWarehouseToday } from '../services/batch-status.js';
import { employeePortraits } from '../../shared/employeePortraits.js';
import { demoDishes, demoProducts, extraBatches, recentOperations } from './demo-data.js';

async function seed(tx) {
  if (
    await tx.product.count() ||
    await tx.dish.count() ||
    await tx.employee.count() ||
    await tx.operation.count()
  ) {
    return false;
  }

  const today = getWarehouseToday();
  const dayStart = Date.parse(today + 'T00:00:00+03:00');
  const elapsedToday = Date.now() - dayStart;

  function dateOnly(offset) {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  }

  const employees = await tx.employee.createManyAndReturn({ data: employeePortraits });
  const employeeIds = employeePortraits.map(({ avatarKey }) =>
    employees.find(employee => employee.avatarKey === avatarKey).id
  );
  const productIds = new Map();
  const batchIds = new Map();
  const dishes = new Map();

  async function receive(batchKey, productKey, daysAgo, quantity, expiresIn, employeeId) {
    const receivedDate = dateOnly(-daysAgo);
    const batch = await tx.batch.create({
      data: {
        productId: productIds.get(productKey),
        receivedDate,
        expiryDate: dateOnly(expiresIn),
        quantityRemaining: quantity,
      },
    });
    batchIds.set(batchKey, batch.id);

    await tx.operation.create({
      data: {
        type: 'delivery',
        employeeId,
        createdAt: new Date(receivedDate + 'T09:00:00+03:00'),
        movements: { create: { batchId: batch.id, quantityChange: quantity } },
      },
    });
  }

  for (const [index, [key, [name, unit, quantity, expiresIn]]] of Object.entries(demoProducts).entries()) {
    const product = await tx.product.create({ data: { name, unit } });
    productIds.set(key, product.id);
    await receive(key, key, 3 + index % 5, quantity, expiresIn, employeeIds[index % employeeIds.length]);
  }

  for (const [index, [key, productKey, daysAgo, quantity, expiresIn]] of extraBatches.entries()) {
    const employeeId = index === 0 ? null : employeeIds[index % employeeIds.length];
    await receive(key, productKey, daysAgo, quantity, expiresIn, employeeId);
  }

  for (const [key, name, description, recipe] of demoDishes) {
    const ingredients = Object.entries(recipe).map(([productKey, quantityPerPortion]) => ({
      productId: productIds.get(productKey),
      quantityPerPortion,
    }));
    const dish = await tx.dish.create({
      data: { name, description, illustrationKey: key, ingredients: { create: ingredients } },
      include: { ingredients: true },
    });
    dishes.set(key, dish);
  }

  // Replay actual stock changes so each batch's balance agrees with its history.
  for (const [index, operation] of recentOperations.entries()) {
    const data = {
      type: operation.type,
      createdAt: new Date(dayStart + elapsedToday * (index + 1) / (recentOperations.length + 1)),
      employeeId: employeeIds[operation.employee],
    };
    let movements;

    if (operation.type === 'cook') {
      const dish = dishes.get(operation.dish);
      const batches = await tx.batch.findMany({
        where: { productId: { in: dish.ingredients.map(ingredient => ingredient.productId) } },
      });
      movements = planFefo(dish.ingredients, batches, operation.portions, today);
      if (movements === null) {
        throw new Error(`Недостаточно демоданных для блюда «${dish.name}»`);
      }
      data.dishId = dish.id;
      data.portions = operation.portions;
    } else {
      movements = [{ batchId: batchIds.get(operation.batch), quantityChange: -operation.quantity }];
      data.reason = operation.reason;
    }

    for (const { batchId, quantityChange } of movements) {
      await tx.batch.update({
        where: { id: batchId },
        data: { quantityRemaining: { increment: quantityChange } },
      });
    }
    await tx.operation.create({ data: { ...data, movements: { create: movements } } });
  }

  return true;
}

try {
  const seeded = await prisma.$transaction(seed);
  console.log(seeded ? 'Демоданные добавлены.' : 'В базе уже есть данные. Seed пропущен.');
} finally {
  await prisma.$disconnect();
}
