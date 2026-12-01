# Тренажёр техасского холдема

Учебное приложение для анализа раздач и практики игры один на один.

## Tech Stack

- [Next.js](https://nextjs.org) 16.2.9 (App Router)
- React 19
- TypeScript
- Tailwind CSS 4
- ESLint
- NestJS, Prisma 7, and PostgreSQL

## Local Setup

Use the latest Node.js 24 LTS release and npm. Start Docker Desktop to run PostgreSQL with Docker Compose on macOS or Windows.

### 1. Install dependencies

Run from the repository root:

```sh
npm ci
npm --prefix backend ci
```

### 2. Set up the development database

Run from the repository root:

```sh
docker compose up -d
```

The local-admin service waits for the user schema, then creates the local demo administrator (admin@gmail.com, password adminadmin). Subsequent runs preserve the account. Omit this demo service in production.

Compose creates `fishka_dev` on first start. The database is available at `127.0.0.1:15432` and uses a named volume to persist data across `docker compose down` and subsequent starts. The credentials in [compose.yaml](compose.yaml) are for local development.

Copy `backend/.env.example` to `backend/.env` if the local file does not already exist. Generate a JWT secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and put the result in `JWT_SECRET`. If you already use a separate PostgreSQL server, keep its `DATABASE_URL` and skip the Compose command. To switch an existing local configuration to Docker, copy the `DATABASE_URL` value from the example. Keep `backend/.env` out of Git.

Apply the migrations and generate the Prisma client from the repository root:

```sh
cd backend
npx prisma migrate deploy --config prisma7.config.ts
npx prisma generate --config prisma7.config.ts
cd ..
```

When you change `backend/prisma/schema.prisma` and need a new migration, run these commands from `backend`:

```sh
npx prisma migrate dev --config prisma7.config.ts --name describe_your_change
npx prisma generate --config prisma7.config.ts
```

`migrate dev` needs a development database role that can create Prisma's shadow database if you haven't configured one separately.

### 3. Start the frontend and API

Start both development servers from the repository root:

```sh
npm run dev:all
```

Press `Ctrl+C` to stop both. Use `npm run dev` for just the frontend or `npm run dev:backend` for just the API.

- Frontend: [http://localhost:3000](http://localhost:3000)
- NestJS API: [http://127.0.0.1:3001](http://127.0.0.1:3001)
- Swagger UI: [http://127.0.0.1:3001/docs](http://127.0.0.1:3001/docs)
- OpenAPI JSON: [http://127.0.0.1:3001/docs-json](http://127.0.0.1:3001/docs-json)

In development, Next.js uses `http://127.0.0.1:3001` for the NestJS API by default. If you run the API at a different address, set `NEST_API_URL` in `.env.local` at the repository root. Set `NEST_API_URL` in the environment when running a production build.

Create a player with `POST /auth/register`, then sign in with `POST /auth/login`.

## Тесты интерфейса

Из корня проекта запустите `npm ci`, затем `npm test`. Vitest и React Testing Library проверяют повторный разбор сохранённой раздачи и восстановление после ошибки расчёта. Серверные действия в этих сценариях заменены тестовыми ответами. Для проверки самого алгоритма и HTTP API запустите `npm --prefix backend run test:all` после настройки отдельной тестовой базы по инструкции ниже.

## Backend Tests

Run the test commands from `backend`:

| Command | What it runs |
| --- | --- |
| `npm test` | Unit tests with mocked dependencies |
| `npm run test:e2e` | HTTP tests against NestJS and PostgreSQL |
| `npm run test:all` | Unit and HTTP tests |
| `npm run typecheck:test` | TypeScript check for source and tests |

The unit tests can run without PostgreSQL. For E2E, create and migrate the separate `fishka_test` database. With Compose, run the following from the repository root (create the database once per volume):

```sh
docker compose exec -T db createdb -U fishka fishka_test
```

With a separate PostgreSQL server, create `fishka_test` on that server and substitute its connection URL below. Run one of the following from `backend` to apply the migrations to `fishka_test` and run all suites.

```powershell
$env:DATABASE_URL = 'postgresql://fishka:fishka_local@127.0.0.1:15432/fishka_test'
npx prisma migrate deploy --config prisma7.config.ts
npm run test:all
```

```sh
export DATABASE_URL='postgresql://fishka:fishka_local@127.0.0.1:15432/fishka_test'
npx prisma migrate deploy --config prisma7.config.ts
npm run test:all
```

With a local PostgreSQL URL, the tests automatically select `fishka_test` using the connection settings in `backend/.env` or the current shell. For a remote server, also set `TEST_DATABASE_URL` to the `fishka_test` URL. Keep the API development terminal separate so it continues using `fishka_dev`.

## Root Scripts

| Command         | Description                   |
| --------------- | ----------------------------- |
| `npm run dev:all` | Start the frontend and API together |
| `npm run dev` | Start the Next.js development server |
| `npm run dev:backend` | Start the NestJS development server |
| `npm run build` | Build for production          |
| `npm run start` | Run the production build      |
| `npm run lint`  | ESLint для Next.js, NestJS и тестов. Любое предупреждение завершает проверку с ошибкой.  |

## Project Structure

- `app/` - App Router pages, layouts, and routes
- `lib/` - Mocked data and utilities (planned)
- `public/` - Static assets
- `backend/` - NestJS API, Prisma schema and migrations, and backend tests

## Poker features

Hand analysis, saved hands, rules, heads-up duels, chip rankings, and staff tools.

## Disclaimer

This is an educational project. No real money is involved.

## Автоматические проверки

Каждый push в `main` запускает [CI](.github/workflows/ci.yml) в GitHub Actions. Параллельно выполняются две задачи: ESLint всего проекта и тесты React в первой, тесты NestJS в другой. Для серверных тестов GitHub запускает отдельный PostgreSQL 17 и применяет миграции к пустой базе `fishka_test`. Результаты и журналы доступны во вкладке Actions → CI.
