# Foodies API

## Про проєкт

Цей репозиторій містить REST API для Foodies, застосунку для пошуку рецептів. API обслуговує
автентифікацію, каталог рецептів, фільтри за категорією, інгредієнтом і регіоном та відгуки.
Клієнтський застосунок розробляється в окремому репозиторії
[lord-of-the-recipes-front](https://github.com/TetiCaceres/lord-of-the-recipes-front).

## Технології

Node.js, Express, TypeScript, PostgreSQL, Prisma, Swagger (OpenAPI), Docker Compose, Cloudinary,
Pino, Helmet та GitHub Actions.

## Запуск локально

Потрібні Node.js 22 (версія з `.nvmrc`) і Docker із Docker Compose. Для першого повного налаштування
після клонування:

```bash
git clone https://github.com/TetiCaceres/lord-of-the-recipes.git
cd lord-of-the-recipes
git checkout dev
npm run dev:setup
```

Команда `npm run dev:setup` встановлює залежності, створює `.env`, генерує локальні JWT secrets,
запускає PostgreSQL, готує dev/test бази, виконує seed і тести, а потім запускає сервер у
watch-режимі. Якщо Cloudinary credentials ще не заповнені, команда збереже підготовлений `.env`,
покаже відсутні змінні та продовжить після повторного запуску.

Для наступних щоденних запусків:

```bash
npm run dev
```

- [Перевірка стану API](http://localhost:3000/api/health)
- [Документація Swagger](http://localhost:3000/api/docs)
- [Postman Collection](postman/foodies-api.postman_collection.json)
- [Production API](https://lord-of-the-recipes.onrender.com/api/health)
- [Production Swagger](https://lord-of-the-recipes.onrender.com/api/docs/)

## Структура

- `src/` — сервер Express, маршрути та логіка API.
- `prisma/` — схема та міграції PostgreSQL.
- `docs/`, `swagger/` — OpenAPI-специфікація (YAML) і зібраний `docs/swagger.json`.
- `data/` — CSV-файли для початкового наповнення бази.

## База даних

PostgreSQL у Docker (порт 5433), доступ через Prisma ORM.

| Команда                                | Що робить                                                |
| -------------------------------------- | -------------------------------------------------------- |
| `npm run db:up`                        | Запускає PostgreSQL                                      |
| `npm run db:down`                      | Зупиняє PostgreSQL                                       |
| `npm run db:seed`                      | Імпортує початкові дані, пропускаючи дублікати           |
| `npm run db:reset`                     | Видаляє локальні дані PostgreSQL і запускає порожню базу |
| `npm run db:migrate -- --name <назва>` | Створює міграцію після зміни `prisma/schema.prisma`      |
| `npm run db:deploy`                    | Застосовує наявні міграції без створення нової           |
| `npm run db:studio`                    | Запускає Prisma Studio                                   |

Версію Prisma не оновлюйте без обговорення з командою (зафіксовано 7.x).

## Корисні команди

| Команда             | Що робить                                         |
| ------------------- | ------------------------------------------------- |
| `npm run dev:setup` | Повністю готує dev/test середовища і запускає API |
| `npm run dev`       | Запускає БД, застосовує міграції та запускає API  |
| `npm run build`     | Генерує Prisma Client і збирає API                |
| `npm start`         | Запускає зібраний API                             |
| `npm run lint`      | Перевіряє код через ESLint                        |
| `npm run typecheck` | Перевіряє типи TypeScript                         |
| `npm test`          | Запускає інтеграційні та unit-тести               |
| `npm run format`    | Форматує файли через Prettier                     |

### Документація API

OpenAPI-специфікацію пишемо вручну в YAML: `docs/openapi.yaml` (корінь) і `swagger/` (шляхи, схеми,
відповіді). Сервер віддає на `/api/docs` зібраний `docs/swagger.json`, тому після зміни YAML
запустіть `npm run build-docs` і закомітьте оновлений `docs/swagger.json`.

| Команда                | Що робить                                                      |
| ---------------------- | -------------------------------------------------------------- |
| `npm run build-docs`   | Збирає YAML у `docs/swagger.json` через Redocly                |
| `npm run preview-docs` | Відкриває локальний перегляд документації (Redoc) з hot reload |
| `npx redocly lint`     | Перевіряє специфікацію за правилами з `redocly.yaml`           |

### Інтеграційні тести

Тести навмисно не використовують `DATABASE_URL`. Створіть окрему базу, застосуйте до неї міграції та
seed, а потім запускайте Vitest:

```bash
docker exec foodies-db createdb -U foodies foodies_test
DATABASE_URL=postgresql://foodies:foodies_dev@localhost:5433/foodies_test npm run db:deploy
DATABASE_URL=postgresql://foodies:foodies_dev@localhost:5433/foodies_test npm run db:seed
npm test
```

Повторний `createdb` може повідомити, що база вже існує — це нормально. `npm test` відмовиться
стартувати, якщо `TEST_DATABASE_URL` відсутній або назва бази не містить окремий сегмент `test`.

## Змінні оточення

Локальні налаштування зберігаються в кореневому `.env`, який ігнорує Git. Перелік змінних є в
[`.env.template`](.env.template).

- `DATABASE_URL` — рядок підключення до PostgreSQL. Для локальної бази він має відповідати
  `POSTGRES_USER`, `POSTGRES_PASSWORD` та `POSTGRES_DB`.
- `TEST_DATABASE_URL` — обов'язковий окремий рядок підключення до тестової БД для `npm test`. Назва
  бази повинна містити окремий сегмент `test` (наприклад, `foodies_test`); тестовий runner
  відмовиться запускатися без цієї змінної або з URL звичайної dev/production бази.
- `FRONTEND_URL` — адреса клієнта, якому дозволені запити до API через CORS.
- `JWT_ACCESS_SECRET` — ключ підпису access-токенів.
- `JWT_REFRESH_SECRET` — окремий ключ підпису refresh-токенів.
- `RATE_LIMIT_WINDOW_MS`, `AUTH_RATE_LIMIT_MAX`, `REFRESH_RATE_LIMIT_MAX` — опціональні налаштування
  rate limiting для non-production (`development`); у `production` завжди діють стандартні ліміти
  (`10` для `register`/`login` і `30` для `refresh` за 15 хвилин).
- `LOG_LEVEL` — необов'язковий рівень Pino (`debug` локально, `info` у production за замовчуванням).
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — доступ до Cloudinary для
  avatar і recipe images.

Під час старту API перевіряє обов'язкові змінні та завершується з помилкою до підключення до БД,
якщо конфігурація неповна. Access і refresh JWT secrets повинні бути різними та мати щонайменше 32
символи.

## Автентифікація

Access token живе 15 хвилин і передається як `Authorization: Bearer <token>`. Refresh session живе 7
днів; у БД зберігається лише SHA-256 hash refresh token. Підтримуються одночасні сесії на кількох
пристроях і rotation під час кожного refresh.

Для browser-клієнта refresh token за замовчуванням зберігається в `HttpOnly` cookie. Native або
server-клієнт може явно надіслати `X-Refresh-Token-Transport: body`; тоді refresh token повертається
та приймається в JSON. Цей заголовок навмисно не дозволений browser CORS policy.

## Основні API-групи

| Prefix                                              | Призначення                                                     |
| --------------------------------------------------- | --------------------------------------------------------------- |
| `/api/auth`                                         | register, login, refresh, logout поточної або всіх сесій        |
| `/api/users`                                        | профілі, avatar, followers і following                          |
| `/api/recipes`                                      | каталог, фільтри, popular, own, favorites і створення/видалення |
| `/api/categories`, `/api/areas`, `/api/ingredients` | довідники для рецептів                                          |
| `/api/testimonials`                                 | відгуки користувачів                                            |

Точні request/response schemas і статуси доступні у Swagger.

## Production і деплой

Backend розгорнуто на Render:
[lord-of-the-recipes.onrender.com](https://lord-of-the-recipes.onrender.com/api/health). Production
Swagger: [API documentation](https://lord-of-the-recipes.onrender.com/api/docs/). Поки frontend не
задеплоєно, production `FRONTEND_URL` містить Render self-origin. Після публікації frontend додайте
його origin другим значенням через кому, без path і `/` наприкінці.

Рекомендована конфігурація для Render або іншої платформи з reverse proxy:

```text
Build command: npm ci --include=dev && npm run build
Start command: npm start
Health check: /api/health
```

Встановіть `NODE_ENV=production`, production `DATABASE_URL`, HTTPS frontend origin у `FRONTEND_URL`,
окремі JWT secrets і Cloudinary credentials. У production Express довіряє одному proxy hop, щоб rate
limiter використовував реальну IP-адресу з платформи, а не адресу proxy. `npm start` спочатку
застосовує наявні Prisma migrations через `prisma migrate deploy`, після чого запускає
скомпільований `dist/server.js`.

Перед деплоєм виконайте:

```bash
npm ci
npm run lint
npm run typecheck
npm run build
npm run db:deploy
npm run db:seed
npm test
```

## Робота з Git

Див. [CONTRIBUTING.md](CONTRIBUTING.md).
