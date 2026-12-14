import express from 'express';
import { ApiError, parseId, requireJsonObject } from '../app.js';
import { requirePositiveInt } from './validation.js';
import { employeePortraits } from '../../shared/employeePortraits.js';

const avatarKeys = new Set(employeePortraits.map(person => person.avatarKey));

function parseName(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new ApiError(400, 'INVALID_INPUT', 'Укажите имя сотрудника');
  }
  return value.trim();
}

function parseAvatarKey(value) {
  if (value === null || avatarKeys.has(value)) return value;
  throw new ApiError(400, 'INVALID_INPUT', 'Неизвестный ключ аватара');
}

export function createEmployeesRouter({ listEmployees, createEmployee, updateEmployee }) {
  const router = express.Router();

  router.get('/employees', async (req, res) => {
    res.json(await listEmployees());
  });

  router.post('/employees', requireJsonObject, async (req, res) => {
    const { name, avatarKey = null } = req.body;
    const employee = await createEmployee({
      name: parseName(name),
      avatarKey: parseAvatarKey(avatarKey)
    });
    res.status(201).json(employee);
  });

  router.patch('/employees/:id', requireJsonObject, async (req, res) => {
    const id = parseId(req.params.id);
    requirePositiveInt(id, 'id');
    const changes = {};

    if (Object.hasOwn(req.body, 'name')) changes.name = parseName(req.body.name);
    if (Object.hasOwn(req.body, 'avatarKey')) changes.avatarKey = parseAvatarKey(req.body.avatarKey);

    if (Object.hasOwn(req.body, 'isActive')) {
      if (typeof req.body.isActive !== 'boolean') {
        throw new ApiError(400, 'INVALID_INPUT', 'isActive должно быть логическим значением');
      }
      changes.isActive = req.body.isActive;
    }

    const employee = await updateEmployee(id, changes);
    if (!employee) {
      throw new ApiError(404, 'NOT_FOUND', 'Сотрудник не найден');
    }

    res.json(employee);
  });

  return router;
}
