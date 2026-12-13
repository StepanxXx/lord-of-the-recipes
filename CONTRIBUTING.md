# Правила роботи з Git

## Гілки

Створюємо від `dev`: `feature/BE-01-auth`, `feature/BE-03-recipes`, `fix/<опис>`. Прямих push у
`main` і `dev` немає.

## Коміти

Формат: `тип(область): опис`

- `feat(backend): add register endpoint`
- `fix(backend): return 409 for duplicate email`
- `chore: update eslint config`

## Pull Request

1. Перед PR: `git pull origin dev` і розв'яжіть конфлікти у своїй гілці.
2. PR у `dev`, назва за форматом коміту, прикріпіть картку Trello.
3. Мінімум 1 approve, CI зелений.
4. Після merge видаліть свою гілку.

## Іменування

- змінні та функції: camelCase
- компоненти та класи: PascalCase
- константи: UPPER_SNAKE_CASE
- назви файлів: тільки англійські літери, без великих літер і пробілів
- без `console.log`
