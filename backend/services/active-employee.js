import { ApiError } from '../app.js';

export async function requireActiveEmployee(tx, employeeId) {
  const employee = await tx.employee.findUnique({
    where: { id: employeeId },
    select: { isActive: true }
  });

  if (!employee) {
    throw new ApiError(404, 'NOT_FOUND', 'Сотрудник не найден');
  }

  if (!employee.isActive) {
    throw new ApiError(409, 'EMPLOYEE_INACTIVE', 'Сотрудник неактивен');
  }
}