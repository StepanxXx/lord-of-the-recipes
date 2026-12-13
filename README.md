# Foodies API

## Про проєкт

Цей репозиторій містить REST API для Foodies, застосунку для пошуку рецептів. API обслуговує
автентифікацію, каталог рецептів, фільтри за категорією, інгредієнтом і регіоном та відгуки.
Клієнтський застосунок розробляється в окремому репозиторії
[lord-of-the-recipes-front](https://github.com/TetiCaceres/lord-of-the-recipes-front).

## Технології

Node.js, Express, TypeScript, PostgreSQL, Prisma, Swagger (OpenAPI), Docker Compose та GitHub
Actions.

## Запуск локально

Потрібні Node.js 22 (версія з `.nvmrc`) і запущений Docker із Docker Compose.

```bash
git clone https://github.com/TetiCaceres/lord-of-the-recipes.git
cd lord-of-the-recipes
git checkout dev

npm run setup      # встановлює залежності й створює .env із шаблону
npm run db:setup   # запускає PostgreSQL, застосовує міграції, наповнює даними
npm run dev        # API на http://localhost:3000
```

- [Перевірка стану API](http://localhost:3000/api/health)
- [Документація Swagger](http://localhost:3000/api/docs)

## Структура

- `src/` — сервер Express, маршрути та логіка API.
- `prisma/` — схема та міграції PostgreSQL.
- `data/` — CSV-файли для початкового наповнення бази.

## База даних

PostgreSQL у Docker (порт 5433), доступ через Prisma ORM.

| Команда                                    | Що робить                                                         |
| ------------------------------------------ | ----------------------------------------------------------------- |
| `npm run db:up`                            | Запускає PostgreSQL                                               |
| `npm run db:down`                          | Зупиняє PostgreSQL                                                |
| `npm run db:setup`                         | Запускає PostgreSQL, застосовує міграції та імпортує `data/*.csv` |
| `npm run db:seed`                          | Імпортує початкові дані, пропускаючи дублікати                    |
| `npm run db:reset`                         | Видаляє локальні дані PostgreSQL і запускає порожню базу          |
| `npm run prisma:migrate -- --name <назва>` | Створює міграцію після зміни `prisma/schema.prisma`               |

Версію Prisma не оновлюйте без обговорення з командою (зафіксовано 7.x).

## Корисні команди

| Команда             | Що робить                          |
| ------------------- | ---------------------------------- |
| `npm run dev`       | Запускає API в режимі розробки     |
| `npm run build`     | Генерує Prisma Client і збирає API |
| `npm start`         | Запускає зібраний API              |
| `npm run lint`      | Перевіряє код через ESLint         |
| `npm run typecheck` | Перевіряє типи TypeScript          |
| `npm run format`    | Форматує файли через Prettier      |

## Змінні оточення

Локальні налаштування зберігаються в кореневому `.env`, який ігнорує Git. Перелік змінних є в
[`.env.template`](.env.template).

- `DATABASE_URL` — рядок підключення до PostgreSQL. Для локальної бази він має відповідати
  `POSTGRES_USER`, `POSTGRES_PASSWORD` та `POSTGRES_DB`.
- `FRONTEND_URL` — адреса клієнта, якому дозволені запити до API через CORS.
- `JWT_ACCESS_SECRET` — ключ підпису access-токенів.
- `JWT_REFRESH_SECRET` — окремий ключ підпису refresh-токенів.
- `RATE_LIMIT_WINDOW_MS`, `AUTH_RATE_LIMIT_MAX`, `REFRESH_RATE_LIMIT_MAX` — опціональні налаштування
  rate limiting для non-production (`development`); у `production` завжди діють стандартні ліміти
  (`10` для `register`/`login` і `30` для `refresh` за 15 хвилин).

## Робота з Git

Див. [CONTRIBUTING.md](CONTRIBUTING.md).
