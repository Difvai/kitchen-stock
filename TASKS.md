# План работ до 16 декабря

Задачи для GitHub Issues. Ответственные по согласованию команды: Сергей, Арсен, Гоша.

## Сергей — база данных и бизнес-логика
- [ ] [S1](https://github.com/Difvai/kitchen-stock/issues/1). Спроектировать шесть сущностей и ограничения; согласовать модель и API с Гошей.
- [ ] [S2](https://github.com/Difvai/kitchen-stock/issues/2). Настроить Prisma/SQLite, миграцию и демоданные.
- [ ] [S3](https://github.com/Difvai/kitchen-stock/issues/3). Реализовать расчёт доступных порций с исключением просрочки.
- [ ] [S4](https://github.com/Difvai/kitchen-stock/issues/4). Реализовать план списания FEFO по партиям; согласовать транзакционную интеграцию с Гошей.
- [ ] [S5](https://github.com/Difvai/kitchen-stock/issues/5). Написать тесты расчёта, FEFO, нехватки и границ срока; проверить и объяснить код.

- [ ] [S6](https://github.com/Difvai/kitchen-stock/issues/20). Сотрудники в БД, связь с операциями и миграция/seed.

## Арсен — frontend
- [ ] [A1](https://github.com/Difvai/kitchen-stock/issues/11). React/Vite: навигация, общие компоненты, обзор.
- [ ] [A2](https://github.com/Difvai/kitchen-stock/issues/12). Склад, карточки партий, состояния срока годности.
- [ ] [A3](https://github.com/Difvai/kitchen-stock/issues/13). Формы создания продукта, поставки и ручного списания.
- [ ] [A4](https://github.com/Difvai/kitchen-stock/issues/14). История, подключение API, загрузка и ошибки.

- [ ] [A5](https://github.com/Difvai/kitchen-stock/issues/19). Страница 404.
- [ ] [A6](https://github.com/Difvai/kitchen-stock/issues/22). Страница сотрудников и общий компонент круглой аватарки.
- [ ] [A7](https://github.com/Difvai/kitchen-stock/issues/23). Выбор сотрудника в шапке, атрибуция форм и фильтры журнала.

## Гоша — fullstack
- [ ] [G1](https://github.com/Difvai/kitchen-stock/issues/6). Express и общие API, проверки ввода, формат ошибок.
- [ ] [G2](https://github.com/Difvai/kitchen-stock/issues/7). API продуктов, партий, поставок, списаний и истории; атомарные операции.
- [ ] [G3](https://github.com/Difvai/kitchen-stock/issues/8). Блюда, рецептуры, экран доступности и приготовления; интегрировать расчёт и FEFO Сергея.
- [ ] [G4](https://github.com/Difvai/kitchen-stock/issues/9). GitHub Actions: тесты, сборка, автоматическое развёртывание; выбрать площадку с постоянным хранилищем SQLite.
- [ ] [G5](https://github.com/Difvai/kitchen-stock/issues/10). Интеграция и проверка полного сценария.

- [ ] [G6](https://github.com/Difvai/kitchen-stock/issues/21). API сотрудников, сохранение автора операций и фильтры; подключение к приготовлению.

Дополнение 11.12: [EMPLOYEES.md](EMPLOYEES.md) — полный контракт и зависимости. #10 включает сквозную проверку авторства.

## Общие контрольные точки
- 9–10 декабря: согласовать API и схему; создать каркас.
- 11–13 декабря: реализовать функции параллельно.
- 14 декабря: объединить, тестировать и развернуть.
- 15 декабря: демонстрация, презентация и подготовка защиты.
- 16 декабря: дедлайн.

Задачи открыты; отмечать после проверки. Не присваивать участникам работу агента как самостоятельную.
