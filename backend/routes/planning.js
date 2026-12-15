import express from 'express';
import { ApiError, parseId, requireJsonObject } from '../app.js';
import { requireCalendarDate, requirePositiveInt } from './validation.js';
import { coversShift, demoCooks, routes, warehouseDate } from '../../shared/planning.js';
import { recordReceipt } from '../services/deliveries.js';
import { makeForecast } from '../planningForecast.js';

const deliveryDetails = {
  items: { orderBy: { id: 'asc' }, include: { product: true } }
};

const invalid = message => new ApiError(400, 'INVALID_INPUT', message);
const missing = message => new ApiError(404, 'NOT_FOUND', message);
const conflict = message => new ApiError(409, 'CONFLICT', message);

export function createPlanningRouter(prisma, now = () => new Date()) {
  const router = express.Router();
  const today = () => warehouseDate(now());
  const getPlan = (db, id) => db.plannedDelivery.findUnique({ where: { id }, include: deliveryDetails });

  router.get('/planned-deliveries', async (req, res) => {
    res.json(await prisma.plannedDelivery.findMany({
      orderBy: [{ acceptedAt: 'asc' }, { arrivesAt: 'asc' }], include: deliveryDetails
    }));
  });

  router.post('/planned-deliveries', requireJsonObject, async (req, res) => {
    const { supplier, routeKey, arrivesAt: arrival, items } = req.body;
    if (typeof supplier !== 'string' || !supplier.trim() || supplier.trim().length > 100) {
      throw invalid('Введите название поставщика, не длиннее 100 символов');
    }
    if (typeof routeKey !== 'string' || !Object.hasOwn(routes, routeKey)) throw invalid('Выберите маршрут');
    if (typeof arrival !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(arrival)) {
      throw invalid('Укажите дату и время поставки');
    }
    requireCalendarDate(arrival.slice(0, 10), 'Дата поставки');
    const arrivesAt = new Date(arrival);
    if (!Number.isFinite(+arrivesAt) || arrivesAt <= now()) throw invalid('Время поставки должно быть в будущем');
    const arrivalDate = warehouseDate(arrivesAt);
    if (!Array.isArray(items) || items.length === 0 || items.length > 30) throw invalid('Добавьте от 1 до 30 позиций');
    const products = new Set();
    const clean = items.map(item => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw invalid('Неверная позиция');
      const { productId, quantity, expiryDate } = item;
      requirePositiveInt(productId, 'Продукт');
      requirePositiveInt(quantity, 'Количество');
      requireCalendarDate(expiryDate, 'Срок годности');
      if (expiryDate < arrivalDate) throw invalid('Срок годности раньше поставки');
      if (products.has(productId)) throw invalid('Один продукт можно указать только один раз');
      products.add(productId);
      return { productId, quantity, expiryDate };
    });
    const result = await prisma.$transaction(async tx => {
      if (await tx.product.count({ where: { id: { in: [...products] } } }) !== products.size) {
        throw missing('Одна из позиций не найдена в каталоге');
      }
      return tx.plannedDelivery.create({
        data: { supplier: supplier.trim(), routeKey, arrivesAt, items: { create: clean } },
        include: deliveryDetails
      });
    });
    res.status(201).json(result);
  });

  router.patch('/planned-deliveries/:id', requireJsonObject, async (req, res) => {
    const id = parseId(req.params.id);
    if (typeof req.body.delayed !== 'boolean') throw invalid('Укажите статус задержки');
    const result = await prisma.$transaction(async tx => {
      const updated = await tx.plannedDelivery.updateMany({
        where: { id, acceptedAt: null }, data: { delayed: req.body.delayed }
      });
      if (updated.count) return getPlan(tx, id);
      if (!await getPlan(tx, id)) throw missing('Поставка не найдена');
      throw conflict('Поставка уже принята');
    });
    res.json(result);
  });

  router.post('/planned-deliveries/:id/accept', requireJsonObject, async (req, res) => {
    const id = parseId(req.params.id);
    const { employeeId } = req.body;
    requirePositiveInt(employeeId, 'Сотрудник');
    const receivedAt = now();
    const receivedDate = warehouseDate(receivedAt);
    const plan = await prisma.$transaction(async tx => {
      // Claim before reading any state. Stock, journal and marker roll back together.
      const claimed = await tx.plannedDelivery.updateMany({
        where: { id, acceptedAt: null }, data: { acceptedAt: receivedAt }
      });
      const entry = await getPlan(tx, id);
      if (!entry) throw missing('Поставка не найдена');
      if (!claimed.count) throw conflict('Поставка уже принята');
      if (entry.items.some(item => item.expiryDate < receivedDate)) {
        throw conflict('В поставке есть позиции с истекшим сроком годности');
      }
      await recordReceipt(tx, entry.items, receivedDate, employeeId);
      return entry;
    });
    res.json(plan);
  });

  router.get('/kitchen-forecast', async (req, res) => {
    const currentDay = today();
    const targetDate = req.query.date ?? currentDay;
    requireCalendarDate(targetDate, 'Дата прогноза');
    if (targetDate < currentDay) throw invalid('Выберите сегодня или будущую дату');
    const [dishes, batches, deliveries] = await prisma.$transaction([
      prisma.dish.findMany({
        orderBy: { name: 'asc' },
        select: { id: true, name: true, illustrationKey: true, ingredients: true }
      }),
      prisma.batch.findMany({ where: { quantityRemaining: { gt: 0 }, expiryDate: { gte: currentDay } } }),
      prisma.plannedDelivery.findMany({ where: { acceptedAt: null }, include: { items: true } })
    ]);
    res.json(makeForecast(dishes, batches, deliveries, currentDay, targetDate));
  });

  router.get('/demo-shift-invitations', async (req, res) => {
    res.json(await prisma.demoShiftInvitation.findMany({
      orderBy: [{ workDate: 'asc' }, { startHour: 'asc' }]
    }));
  });

  router.post('/demo-shift-invitations', requireJsonObject, async (req, res) => {
    const { cookKey, workDate, startHour, endHour } = req.body;
    const cook = demoCooks.find(person => person.key === cookKey);
    if (!cook) throw missing('Демонстрационный профиль не найден');
    requireCalendarDate(workDate, 'Дата смены');
    if (workDate < today() || !coversShift(cook, startHour, endHour)) {
      throw invalid('Смена не входит в доступные часы');
    }
    const cost = (endHour - startHour) * cook.rate;
    // The overlap check and insert are one SQLite write statement.
    const rows = await prisma.$queryRaw`
      INSERT INTO "DemoShiftInvitation" ("cookKey", "workDate", "startHour", "endHour", "cost")
      SELECT ${cookKey}, ${workDate}, ${startHour}, ${endHour}, ${cost}
      WHERE NOT EXISTS (
        SELECT 1 FROM "DemoShiftInvitation"
        WHERE "cookKey" = ${cookKey} AND "workDate" = ${workDate}
          AND "startHour" < ${endHour} AND "endHour" > ${startHour}
      )
      RETURNING "id"`;
    if (!rows.length) throw conflict('У этого повара уже есть приглашение на это время');
    res.status(201).json(await prisma.demoShiftInvitation.findUnique({ where: { id: Number(rows[0].id) } }));
  });

  return router;
}
