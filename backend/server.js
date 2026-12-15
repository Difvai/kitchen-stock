import express from 'express';
import { createApp } from './app.js';
import { prisma } from './db/client.js';
import { createProductsRouter } from './routes/products.js';
import { createDeliveriesRouter } from './routes/deliveries.js';
import { createDelivery } from './services/deliveries.js';
import { createBatchesRouter } from './routes/batches.js';
import { createStockRouter } from './routes/stock.js';
import { createWriteoffsRouter } from './routes/writeoffs.js';
import { createWriteoff } from './services/writeoffs.js';
import { createOperationsRouter } from './routes/operations.js';
import { listOperations } from './services/operations.js';
import { createDishesRouter } from './routes/dishes.js';
import { createDish, listDishes, updateDish, getDishAvailability } from './services/dishes.js';
import { createCookingRouter } from './routes/cooking.js';
import { cookDish } from './services/cooking.js';
import { createEmployeesRouter } from './routes/employees.js';
import { createPlanningRouter } from './routes/planning.js';

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';

const apiRoutes = express.Router();
apiRoutes.use(createPlanningRouter(prisma));

apiRoutes.use(createProductsRouter({
  createProduct: data => prisma.product.create({ data }),
  listProducts: () => prisma.product.findMany({ orderBy: { id: 'asc' } }),
  renameProduct: async (id, name) => {
    const [product] = await prisma.product.updateManyAndReturn({
      where: { id },
      data: { name }
    });

    return product;
  }
}));

apiRoutes.use(createDeliveriesRouter({ createDelivery }));
apiRoutes.use(createBatchesRouter({
  listBatches: () => prisma.batch.findMany({ orderBy: { id: 'asc' } })
}));
apiRoutes.use(createStockRouter({
  listProductsWithBatches: () => prisma.product.findMany({
    orderBy: { id: 'asc' },
    include: {
      batches: { select: { quantityRemaining: true, expiryDate: true } }
    }
  })
}));
apiRoutes.use(createWriteoffsRouter({ createWriteoff }));
apiRoutes.use(createOperationsRouter({ listOperations }));
apiRoutes.use(createDishesRouter({ listDishes, createDish, updateDish, getDishAvailability }));
apiRoutes.use(createCookingRouter({ cookDish }));
apiRoutes.use(createEmployeesRouter({
  listEmployees: () => prisma.employee.findMany({ orderBy: { id: 'asc' } }),
  createEmployee: data => prisma.employee.create({ data }),
  updateEmployee: async (id, data) => {
    if (Object.keys(data).length === 0) {
      return prisma.employee.findUnique({ where: { id } });
    }

    const [employee] = await prisma.employee.updateManyAndReturn({ where: { id }, data });
    return employee;
  }
}));
createApp({ apiRoutes }).listen(port, host, () => {
  console.log('KitchenStock API: http://localhost:' + port);
});