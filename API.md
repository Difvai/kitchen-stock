# API — рабочий контракт v0.2

Согласовать перед реализацией. JSON, REST, префикс /api. ID — целые положительные числа. Даты партии в формате YYYY-MM-DD, моменты операций — ISO 8601. Количества в закреплённой единице: g, ml, pcs; для MVP предлагаются целые числа. При изменении формата обновить контракт и тесты.

| Метод | Путь | Тело запроса / результат |
|---|---|---|
| GET | /products | Product[] |
| POST | /products | {name, unit} → Product |
| PATCH | /products/:id | {name} → Product |
| GET | /batches | Batch[] |
| POST | /deliveries | {productId, quantity, receivedDate, expiryDate, employeeId} → Batch |
| GET | /stock | Stock[] |
| GET | /dishes | Dish[] |
| GET | /dishes?include=availability | Dish[] с полем `availability` у каждого блюда. Значение — `{portions, limitingProductIds}` или `null` для пустого рецепта. Расчёт независимый по одному снимку остатков. |
| POST | /dishes | {name, description, illustrationKey?, ingredients:[{productId, quantityPerPortion}]} → Dish |
| PATCH | /dishes/:id | те же поля, при передаче ingredients — замена рецептуры → Dish |
| GET | /dishes/:id/availability | {dishId, portions, limitingProductIds} |
| POST | /cook | {dishId, portions, employeeId} → Operation |
| POST | /writeoffs | {batchId, quantity, reason, employeeId} → Operation |
| GET | /operations?employeeId=&type= | Operation[] (новые сначала; оба фильтра необязательны) |
| GET | /employees | Employee[] |
| POST | /employees | {name, avatarKey?} → Employee |
| PATCH | /employees/:id | {name?, avatarKey?, isActive?} → Employee |

## Формы данных (предложение)
- Product: {id, name, unit}.
- Batch: {id, productId, receivedDate, expiryDate, quantityRemaining, status}; status: valid, expiring, expired. Пустые партии сохраняются для истории.
- Stock: {productId, name, unit, totalQuantity, availableQuantity, expiredQuantity}.
- Dish: {id, name, description, illustrationKey, ingredients:[{productId, quantityPerPortion}]}.
- `illustrationKey` — ключ из [списка иконок](shared/dishIcons.js). При создании без ключа используется общая иконка. PATCH без ключа сохраняет выбор, `null` сбрасывает его. Для неизвестного значения сервер возвращает 400.
- Employee: {id, name, avatarKey, isActive}; avatarKey может быть null.
- Operation: {id, type, createdAt, dishId, portions, reason, employeeId, employee, movements:[{batchId, productId, quantityChange}]}; type: delivery, cook, writeoff. Неприменимые поля — null. Поставка положительна, расход отрицателен.
- Ошибки: {error:{code,message}}. 400 — неверный ввод, 404 — объект не найден, 409 — недостаточный остаток, 500 — непредвиденная ошибка. Создание: 201; чтение и изменение: 200.

API расчёта не меняет данные. Приготовление повторно проверяет остатки в транзакции; при конфликте возвращает 409 и не сохраняет ни движения, ни частичные изменения. UI обновляет остатки после успешного ответа.

## Дополнение 11.12: сотрудники

Правила выбора исполнителя, атрибуция, фильтры, статусы ошибок, совместимость со старой историей и зоны ответственности: [EMPLOYEES.md](EMPLOYEES.md). Для новых поставок, списаний и приготовлений employeeId обязателен; проверка активного сотрудника и создание операции выполняются атомарно. Для старой истории employeeId/employee могут быть null.
