# Foodies API — навчальний план і прогрес бекенду

Оновлено 14 грудня 2026 року для гілки `fix/BE-08-final-audit`, базовий коміт `24f3279`.

Цей файл є журналом нашої роботи. Кроки 1–9 виконувалися у навчальному форматі студентом із
послідовним review; за подальшою вказівкою студента кроки 10–15 реалізовані й перевірені асистентом.

## Правила роботи

1. Одночасно виконується лише один активний крок.
2. Перед змінами студент створює окрему feature-гілку від актуальної `dev`.
3. Реалізація спирається насамперед на матеріали з `coverage/notes` і правила з
   `coverage/swagger-rull`.
4. Крок завершено лише після перевірки поведінки API, `npm run lint`, `npm run typecheck` і
   `npm run build`.
5. Для кожного завершеного етапу журнал містить фактичні runtime/static перевірки та відомі
   зовнішні блокери.

## Актуальний стан

Усі 23 прикладні ендпоїнти з backend-ТЗ реалізовані й пройшли runtime-аудит. Розширений auth додає
ще refresh і logout-all, а health endpoint використовується для deployment check; OpenAPI загалом
містить 26 операцій.

| Частина API | Стан | Примітка |
| --- | ---: | --- |
| `/auth` | Готово | Multi-device access/refresh lifecycle, rotation, logout і logout-all перевірені runtime та інтеграційними тестами. |
| `/users` | Готово | Профілі, avatar lifecycle, followers/following і Swagger перевірені. |
| Довідники та відгуки | Готово | Categories, areas, ingredients і testimonials перевірені через API. |
| Публічні `/recipes` | Готово | Фільтри з пагінацією, деталі й популярні рецепти перевірені. |
| Улюблені рецепти | Готово | CRUD, ізоляція користувачів та помилки перевірені runtime й тестами. |
| Власні рецепти | Готово | Multipart create, ownership, delete cascade та upload cleanup перевірені. |
| Swagger | Готово | 26 операцій, 17 schemas, 23 унікальні refs; відсутніх refs або responses немає. |
| Автотести | 14/14 | Чотири test files: auth, users, recipes і environment; CI має окремий PostgreSQL service. |
| Деплой | Очікує URL | Production-конфігурація й інструкції готові; фактичний зовнішній deployment ще треба виконати й перевірити через `/api/health`. |

## Базова перевірка

14 грудня 2026 року в `fix/BE-08-final-audit` успішно виконано:

- `npm run lint`;
- `npm run typecheck`;
- `npm run build`;
- `npm test` — 14/14;
- `npm audit --omit=dev` — 0 vulnerabilities;
- Prisma migrate status і повторний seed на окремій `foodies_test`.

## План завершення

- [x] Крок 1. Провести runtime-аудит трьох операцій з улюбленими рецептами.
- [x] Крок 2. Розширити auth: модель refresh-сесії та міграція.
- [x] Крок 3. Розширити auth: token service і створення multi-device сесії.
- [x] Крок 4. Розширити auth: перевірка токенів і атомарна rotation.
- [x] Крок 5. Розширити auth: controllers, access middleware, cookie, `/auth/refresh`, logout і logout-all.
- [x] Крок 6. Додати rate limit, Swagger і Postman для нового auth flow.
- [x] Крок 7. Гарантувати очищення тимчасових upload-файлів і узгодити upload-помилки.
- [x] Крок 8. Додати базові HTTP security headers через Helmet.
- [x] Крок 9. Додати структуроване логування через Pino і `pino-http`.
- [x] Крок 10. Провести runtime-аудит створення, списку й видалення власних рецептів.
- [x] Крок 11. Провести поведінковий аудит `/users`, виправити знайдені розбіжності та завершити його Swagger-схеми.
- [x] Крок 12. Звірити весь OpenAPI-контракт із реальною поведінкою API та фронтендом.
- [ ] Крок 13. Перевірити чисті міграції й seed, production-конфігурацію, CORS, README та деплой.
  Локальна й production-ready частини завершені; лишився фактичний deployment і health-check його URL.
- [x] Крок 14. Додати інтеграційні тести auth lifecycle та решти критичних сценаріїв.
- [x] Крок 15. Провести фінальний backend-аудит за TECH-критеріями й підготувати проєкт до code review ментора.

## Активний крок

**Крок 13 — зовнішній deployment.**

Створити production PostgreSQL і Web Service на Render або аналогу, встановити змінні з
`.env.template`, виконати build/start команди з README та перевірити публічні `/api/health` і
`/api/docs`. Після цього додати URL сервісу до README й закрити крок 13.

## Журнал перевірок

- 13.12.2026 — повторно звірено ТЗ з актуальною `dev`: після злиття `BE-05-users` старий підрахунок
  `10/23` став неактуальним; зафіксовано `17/23`.
- 13.12.2026 — базові статичні перевірки та збірка пройшли; активовано крок 1.
- 13.12.2026 — merge request №10 (`33b3659`) додав усі шість приватних операцій `/recipes`;
  підрахунок оновлено до `23/23 у коді`.
- 13.12.2026 — повторні `lint`, `typecheck` і `build` пройшли. Виявлено відсутність створення
  `os.tmpdir()/foodies-uploads`; активний крок замінено на виправлення upload-інфраструктури.
- 13.12.2026 — перевірено реалізацію встановленого `multer@2.5.0`: для рядкового `destination`
  бібліотека сама виконує `mkdirSync(..., { recursive: true })`. Попередній висновок про upload
  визнано помилковим; завдання відкликано, активовано runtime-аудит приватних `/recipes`.
- 13.12.2026 — runtime-аудит favorites підтверджено студентом; крок 1 завершено.
- 13.12.2026 — проаналізовано `StepanxXx/announcement-boards`: вирішено адаптувати access/refresh
  flow з rotation, HttpOnly cookie та rate limit, але зберігати hash refresh token замість raw JWT.
- 13.12.2026 — перше review кроку 2: `prisma validate`, lint, typecheck і build проходять, але
  relation створено one-to-many, `userId` і `tokenHash` не унікальні, а `tokenHash` не відображено
  на snake_case колонку. Крок залишено активним до коригувальної міграції.
- 13.12.2026 — за рішенням студента auth розширено до багатьох одночасних входів. One-to-many
  relation і звичайний індекс `userId` підтверджені як правильні; з попереднього review лишається
  виправити тільки унікальний `tokenHash` та колонку `token_hash`.
- 13.12.2026 — друге review кроку 2: коригувальна міграція правильно додає унікальний
  `token_hash`, лишає неунікальний індекс `user_id`; усі перевірки проходять. Залишилось лише
  перейменувати relation-масив `refreshToken` на `refreshTokens` без нової міграції.
- 13.12.2026 — relation перейменовано на `refreshTokens`; Prisma validation і typecheck пройшли.
  Крок 2 завершено, активовано крок 3.
- 13.12.2026 — перше review кроку 3: статичні перевірки проходять, але secrets помилково записані
  в `.env.template`, `expiresAt` дорівнює поточному часу, hash має base64 замість hex, немає
  перевірки env, а cookie/verify логіка передчасно скопійована зі старим `JWT_SECRET`. Крок 3
  залишено активним до виправлення security-контракту.
- 13.12.2026 — друге review кроку 3: payload, TTL, `expiresAt`, SHA-256 hex і запис сесії
  виправлено. Залишились некоректні placeholders/опис secrets та невикористаний `Response`, через
  який lint не проходить.
- 13.12.2026 — фінальне review кроку 3: secret scan чистий, lint, typecheck, build, Prisma validate
  і diff check пройшли. Крок 3 завершено, активовано крок 4.
- 13.12.2026 — на прохання студента завершено `authServices.ts`: Joi-перевірка payload,
  access/refresh verify, унікальні `jti` та атомарна rotation через умовний `updateMany`. Lint,
  typecheck, build і diff check пройшли. Крок 4 завершено, активовано крок 5.
- 13.12.2026 — перше review кроку 5: register/login, session-aware middleware, rotation,
  logout/logout-all, CORS/cookies і legacy migration зібрані; всі статичні перевірки проходять.
  Знайдено можливий `500` для refresh без cookie/body та неузгоджену видачу raw refresh token
  всім browser-клієнтам. Крок лишено активним до оформлення безпечного dual transport.
- 13.12.2026 — фінальне review кроку 5: lint, typecheck, build, Prisma validate, migrations і
  secret scan пройшли. Runtime підтвердив cookie/body login та rotation, `401` для reuse старого
  refresh token, ізоляцію logout між двома сесіями й інвалідацію всіх сесій через logout-all.
  Тестові дані видалено; крок 5 завершено, активовано крок 6.
- 13.12.2026 — перше review кроку 6: lint, typecheck і build пройшли. Runtime-перевірка rate
  limiter підтвердила `429` на одинадцятому запиті до login, `Retry-After: 900` і JSON-помилку
  `Too many requests`. Swagger описує новий auth flow. У Postman Collection знайдено два блокери
  послідовного запуску папки `Auth`: body-mode login очищає cookie до cookie refresh, а запит
  `Logout all sessions` продубльований. Крок 6 лишено активним до виправлення структури колекції.
- 13.12.2026 — фінальне review кроку 6: Postman auth-запити розділено на `Cookie transport`,
  `Body transport` і `Multi-device sessions`, cookie refresh виконується до body mode, дубль
  `Logout all sessions` видалено. JSON валідний, усі 18 Postman scripts компілюються; lint,
  typecheck і build проходять. Крок 6 завершено, активовано крок 7.
- 13.12.2026 — повторно проаналізовано актуальний `StepanxXx/announcement-boards` на коміті
  `b40387c`. Для Foodies відібрано гарантований upload cleanup через `finally`, Helmet і Pino;
  auth, router-wide rate limit та перехід на Zod/OpenAPI registry не переносимо, бо поточний auth
  безпечніший, а зміна validation/documentation stack не виправдана. На прохання студента
  інтеграційні тести перенесено до кроку 14; активовано upload lifecycle як крок 7.
- 13.12.2026 — у гілці `fix/upload-lifecycle` завершено крок 7: lifecycle middleware очищує
  Multer-файл на `finish/close`, Cloudinary helper більше не керує локальним файлом,
  `LIMIT_FILE_SIZE` повертає `413`, а image-service failure — контрольований `502`. Swagger
  оновлено для recipe/avatar upload. Runtime підтвердив `400/413` без temp-витоків,
  idempotent cleanup і `502` mapping; lint, typecheck і build пройшли. Активовано крок 8.
- 13.12.2026 — перше review кроку 8 у `feat/http-security`: Helmet підключено окремо для
  Swagger і JSON API, lint/typecheck/build проходять; health і docs мають security headers,
  Swagger HTML/CSS/JS повертаються з `200`. Виявлено один блокер: CORS preflight завершується до
  Helmet і все ще повертає `X-Powered-By: Express`. Потрібно глобально вимкнути цей Express header
  через app setting та повторити runtime-перевірку `OPTIONS`.
- 13.12.2026 — фінальне review кроку 8: `app.disable('x-powered-by')` прибрав disclosure також із
  CORS preflight, Node contract стандартизовано на `>=22` відповідно до `.nvmrc`, README і
  `helmet@9`. Runtime підтвердив security headers для health/docs, завантаження Swagger assets і
  `204` CORS preflight без `X-Powered-By`; lint, typecheck і build пройшли. Крок 8 завершено,
  активовано крок 9.
- 13.12.2026 — review кроку 9 у `feat/structured-logging`: development pretty logs і production
  JSON logs перевірені runtime, custom/generated `X-Request-Id` працюють, health access-log
  пропускається, `404` має warn level, а graceful SIGINT завершує HTTP і Prisma з кодом 0.
  Authorization, Cookie, Set-Cookie, password, access/refresh tokens і environment secrets
  редагуються; `500` логгується з request id, але маскується для клієнта. Lint, typecheck і build
  пройшли. Крок 9 завершено, активовано крок 10.
- 14.12.2026 — runtime-аудит кроку 10 підтвердив `401/400/403/404/413`, валідний multipart create,
  owner isolation, ingredient relations, delete cascade і Cloudinary/temp cleanup. Крок 10 завершено.
- 14.12.2026 — аудит `/users` підтвердив профілі й counters, avatar lifecycle, follow/unfollow,
  пагінацію та ізоляцію. Виправлено статус follow, race-safe duplicate follow, idempotent delete й
  cleanup нового Cloudinary image при DB failure; Swagger завершено. Крок 11 завершено.
- 14.12.2026 — OpenAPI-аудит нарахував 26 operations, 17 schemas і 23 унікальні refs без missing
  refs або operations без responses; звірено поточні frontend calls і Postman. Крок 12 завершено.
- 14.12.2026 — на чистій `foodies_test` успішно застосовано 4 migrations і seed: 27 areas,
  15 categories, 574 ingredients, 3 users, 3 testimonials, 285 recipes і 2990 recipe ingredients.
  Production env validation, CORS, proxy trust, graceful shutdown і README готові; крок 13 очікує
  лише фактичний зовнішній deployment та health-check його URL.
- 14.12.2026 — додано Vitest/Supertest integration suite. Захищено запуск від випадкового
  використання dev/production БД: `TEST_DATABASE_URL` обов'язковий, а назва БД має містити окремий
  сегмент `test`. На чистій PostgreSQL пройшли 4 test files і 14/14 tests. GitHub Actions отримав
  PostgreSQL 16 service, migrations, seed і test stage. Крок 14 завершено.
- 14.12.2026 — фінальний backend TECH-аудит: lint, typecheck, build, diff check, OpenAPI і тести
  проходять; секрети не закомічені. `npm audit` спочатку знайшов advisory у транзитивних `effect`
  та `glob`; вузькі patched overrides `effect@3.22.1` і `glob@15.0.3` перевірені Prisma generate,
  migrations, Swagger та всіма тестами, після чого audit показав 0 vulnerabilities. Зовнішні
  критерії deployment URL, cleanup remote feature-гілок, frontend/PageSpeed та mentor review
  лишаються командними діями поза локальним backend-аудитом. Крок 15 завершено.
- 14.12.2026 — автоматизовано локальне розгортання для розробки. `npm run dev:setup`
  встановлює залежності, створює `.env`, генерує відсутні JWT secrets і test DB URL, перевіряє
  локальність БД, запускає Docker, готує й наповнює dev/test бази, виконує 14 тестів і запускає
  watch-сервер. `npm run dev` залишено як коротку команду для щоденної роботи. Повний bootstrap
  повторно пройшов на наявних базах без дублювання seed-даних. Застарілі дублікати `setup`,
  `dev:bootstrap`, `dev:start`, `db:setup` і `prisma:*` видалено; DB-команди уніфіковано як `db:*`.
