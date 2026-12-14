import { prisma } from '../db/client.js';

const today = new Date();

function dateOnly(daysFromToday) {
  const date = new Date(today);
  date.setUTCDate(date.getUTCDate() + daysFromToday);
  return date.toISOString().slice(0, 10);
}

async function seed(tx) {
  if (
    await tx.product.count() ||
    await tx.dish.count() ||
    await tx.employee.count() ||
    await tx.operation.count()
  ) {
    return false;
  }

  const anna = await tx.employee.create({ data: { name: 'Анна Волкова' } });
  const boris = await tx.employee.create({ data: { name: 'Борис Орлов' } });
  await tx.employee.create({ data: { name: 'Вера Летова', isActive: false } });

  const tomatoes = await tx.product.create({ data: { name: 'Томаты', unit: 'g' } });
  const cucumbers = await tx.product.create({ data: { name: 'Огурцы', unit: 'g' } });
  const salad = await tx.dish.create({
    data: {
      name: 'Салат',
      description: 'Салат из томатов и огурцов',
      ingredients: {
        create: [
          { productId: tomatoes.id, quantityPerPortion: 100 },
          { productId: cucumbers.id, quantityPerPortion: 80 },
        ],
      },
    },
  });

  async function receive(productId, quantity, daysBefore, daysUntilExpiry, employeeId) {
    const batch = await tx.batch.create({
      data: {
        productId,
        quantityRemaining: quantity,
        receivedDate: dateOnly(-daysBefore),
        expiryDate: dateOnly(daysUntilExpiry),
      },
    });
    await tx.operation.create({
      data: {
        type: 'delivery',
        employeeId,
        createdAt: new Date(batch.receivedDate),
        movements: { create: { batchId: batch.id, quantityChange: quantity } },
      },
    });
    return batch;
  }

  const expiredTomatoes = await receive(tomatoes.id, 1000, 7, -2, null);
  const firstTomatoes = await receive(tomatoes.id, 2000, 1, 2, anna.id);
  await receive(tomatoes.id, 5000, 1, 7, anna.id);
  const freshCucumbers = await receive(cucumbers.id, 4000, 1, 7, anna.id);

  await tx.operation.create({
    data: {
      type: 'cook',
      dishId: salad.id,
      portions: 2,
      employeeId: boris.id,
      movements: {
        create: [
          { batchId: firstTomatoes.id, quantityChange: -200 },
          { batchId: freshCucumbers.id, quantityChange: -160 },
        ],
      },
    },
  });
  await tx.batch.update({
    where: { id: firstTomatoes.id },
    data: { quantityRemaining: { decrement: 200 } },
  });
  await tx.batch.update({
    where: { id: freshCucumbers.id },
    data: { quantityRemaining: { decrement: 160 } },
  });

  await tx.operation.create({
    data: {
      type: 'writeoff',
      employeeId: anna.id,
      reason: 'Истёк срок годности',
      movements: { create: { batchId: expiredTomatoes.id, quantityChange: -200 } },
    },
  });
  await tx.batch.update({
    where: { id: expiredTomatoes.id },
    data: { quantityRemaining: { decrement: 200 } },
  });

  return true;
}

try {
  const seeded = await prisma.$transaction(seed);
  console.log(seeded ? 'Демоданные добавлены.' : 'В базе уже есть данные. Seed пропущен.');
} finally {
  await prisma.$disconnect();
}
