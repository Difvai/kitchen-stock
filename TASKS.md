# План работ до 16 декабря

Задачи для GitHub Issues. Ответственные по согласованию команды: Сергей, Арсен, Гоша.

## Сергей — база данных и бизнес-логика
- [x] [S1](https://github.com/Difvai/kitchen-stock/issues/1). Спроектировать шесть сущностей и ограничения; согласовать модель и API с Гошей.
- [x] [S2](https://github.com/Difvai/kitchen-stock/issues/2). Настроить Prisma/SQLite, миграцию и демоданные.
- [x] [S3](https://github.com/Difvai/kitchen-stock/issues/3). Реализовать расчёт доступных порций с исключением просрочки.
- [x] [S4](https://github.com/Difvai/kitchen-stock/issues/4). Реализовать план списания FEFO по партиям; согласовать транзакционную интеграцию с Гошей.
- [x] [S5](https://github.com/Difvai/kitchen-stock/issues/5). Написать тесты расчёта, FEFO, нехватки и границ срока; проверить и объяснить код.

- [x] [S6](https://github.com/Difvai/kitchen-stock/issues/20). Сотрудники в БД, связь с операциями и миграция/seed.

## Арсен — frontend
- [x] [A1](https://github.com/Difvai/kitchen-stock/issues/11). React/Vite: навигация, общие компоненты, обзор.
- [x] [A2](https://github.com/Difvai/kitchen-stock/issues/12). Склад, карточки партий, состояния срока годности.
- [x] [A3](https://github.com/Difvai/kitchen-stock/issues/13). Формы создания продукта, поставки и ручного списания.
- [x] [A4](https://github.com/Difvai/kitchen-stock/issues/14). История, подключение API, загрузка и ошибки.

- [x] [A5](https://github.com/Difvai/kitchen-stock/issues/19). Страница 404.
- [x] [A6](https://github.com/Difvai/kitchen-stock/issues/22). Страница сотрудников и общий компонент круглой аватарки.
- [x] [A7](https://github.com/Difvai/kitchen-stock/issues/23). Выбор сотрудника в шапке, атрибуция форм и фильтры журнала.

## Гоша — fullstack
- [x] [G1](https://github.com/Difvai/kitchen-stock/issues/6). Express и общие API, проверки ввода, формат ошибок.
- [x] [G2](https://github.com/Difvai/kitchen-stock/issues/7). API продуктов, партий, поставок, списаний и истории; атомарные операции.
- [x] [G3](https://github.com/Difvai/kitchen-stock/issues/8). Блюда, рецептуры, экран доступности и приготовления; интегрировать расчёт и FEFO Сергея.
- [x] [G4](https://github.com/Difvai/kitchen-stock/issues/9). GitHub Actions: тесты, сборка, автоматическое развёртывание; выбрать площадку с постоянным хранилищем SQLite.
- [x] [G5](https://github.com/Difvai/kitchen-stock/issues/10). Интеграция и проверка полного сценария.

- [x] [G6](https://github.com/Difvai/kitchen-stock/issues/21). API сотрудников, сохранение автора операций и фильтры; подключение к приготовлению.

Дополнение 11.12: [EMPLOYEES.md](EMPLOYEES.md) — полный контракт и зависимости. #10 включает сквозную проверку авторства.

## Общие контрольные точки
- 9–10 декабря: согласовать API и схему; создать каркас.
- 11–13 декабря: реализовать функции параллельно.
- 14 декабря: объединить, тестировать и развернуть.
- 15 декабря: демонстрация, презентация и подготовка защиты.
- 16 декабря: дедлайн.

Отметки отражают закрытие задач в GitHub, а не новую проверку работающего сайта. Фактическое использование ИИ описано в [журнале](AI-USAGE.md).

## Дополнительные задачи

Номера S и A продолжают первоначальную схему; для поздних задач они добавлены по автору связанного PR и не означают, что работа выполнялась без помощи ИИ.

- [x] [S7 — демонстрационные данные](https://github.com/Difvai/kitchen-stock/issues/43)
- [x] [S8 — светлая тема Tiffany](https://github.com/Difvai/kitchen-stock/issues/46)
- [x] [A8 — карточки блюд](https://github.com/Difvai/kitchen-stock/issues/45)
- [x] [A9 — иконки блюд](https://github.com/Difvai/kitchen-stock/issues/50)
- [x] [A10 — названия блюд в истории](https://github.com/Difvai/kitchen-stock/issues/53)
- [x] [A11 — загрузка доступности каталога](https://github.com/Difvai/kitchen-stock/issues/54)
- [x] [A12 — защита изменений рецепта](https://github.com/Difvai/kitchen-stock/issues/55)
- [x] [A13 — иконки в истории](https://github.com/Difvai/kitchen-stock/issues/56)
- [x] [A14 — фотографии продуктов](https://github.com/Difvai/kitchen-stock/issues/61)
- [x] [A15 — партии, рекомендации и чеки](https://github.com/Difvai/kitchen-stock/issues/63)
- [x] [A16 — поставки, прогноз и демосмены](https://github.com/Difvai/kitchen-stock/issues/65)
- [ ] [S9 — документация перед защитой](https://github.com/Difvai/kitchen-stock/issues/69)

Анимации добавлены в [PR #67](https://github.com/Difvai/kitchen-stock/pull/67); отдельной задачи для него нет.
