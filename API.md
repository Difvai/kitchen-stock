# API — рабочий контракт v0.1

Согласовать перед реализацией. JSON, REST, префикс /api. ID — целые положительные числа. Даты партии в формате YYYY-MM-DD, моменты операций — ISO 8601. Количества в закреплённой единице: g, ml, pcs; для MVP предлагаются целые числа. При изменении формата обновить контракт и тесты.

| Метод | Путь | Тело запроса / результат |
|---|---|---|
| GET | /products | Product[] |
| POST | /products | {name, unit} → Product |
| PATCH | /products/:id | {name} → Product |
| GET | /batches | Batch[] |
| POST | /deliveries | {productId, quantity, receivedDate, expiryDate} → Batch |
| GET | /stock | Stock[] |
| GET | /dishes | Dish[] |
| POST | /dishes | {name, description, ingredients:[{productId, quantityPerPortion}]} → Dish |
| PATCH | /dishes/:id | те же поля, при передаче ingredients — замена рецептуры → Dish |
| GET | /dishes/:id/availability | {dishId, portions, limitingProductIds} |
| POST | /cook | {dishId, portions} → Operation |
| POST | /writeoffs | {batchId, quantity, reason} → Operation |
| GET | /operations | Operation[] (новые сначала) |

## Формы данных (предложение)
- Product: {id, name, unit}.
- Batch: {id, productId, receivedDate, expiryDate, quantityRemaining, status}; status: valid, expiring, expired. Пустые партии сохраняются для истории.
- Stock: {productId, name, unit, totalQuantity, availableQuantity, expiredQuantity}.
- Dish: {id, name, description, ingredients:[{productId, quantityPerPortion}]}.
- Operation: {id, type, createdAt, dishId, portions, reason, movements:[{batchId, productId, quantityChange}]}; type: delivery, cook, writeoff. Неприменимые поля — null. Поставка положительна, расход отрицателен.
- Ошибки: {error:{code,message}}. 400 — неверный ввод, 404 — объект не найден, 409 — недостаточный остаток, 500 — непредвиденная ошибка. Создание: 201; чтение и изменение: 200.

API расчёта не меняет данные. Приготовление повторно проверяет остатки в транзакции; при конфликте возвращает 409 и не сохраняет ни движения, ни частичные изменения. UI обновляет остатки после успешного ответа.
