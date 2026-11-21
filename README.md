# Online Casino (Virtual Currency)

A Next.js learning project: an online casino that uses a virtual (non-real-money) currency.

## Tech Stack

- [Next.js](https://nextjs.org) 16.2.9 (App Router)
- React 19
- TypeScript
- Tailwind CSS 4
- ESLint
- NestJS, Prisma 7, and PostgreSQL

## Local Setup

Use Node.js 22.12+ on the 22.x line, or a newer Node.js release supported by Prisma. You also need npm and a running PostgreSQL server. The commands below assume PostgreSQL is local.

### 1. Install dependencies

Run from the repository root:

```sh
npm ci
npm --prefix backend ci
```

### 2. Set up the development database

Create a PostgreSQL database named `fishka_dev` in pgAdmin or with your preferred PostgreSQL client. Create `backend/.env` and replace the placeholders with your local PostgreSQL credentials and a generated JWT secret:

```dotenv
DATABASE_URL=postgresql://postgres:YOUR_LOCAL_PASSWORD@127.0.0.1:5432/fishka_dev
JWT_SECRET=YOUR_GENERATED_JWT_SECRET
```

To generate a JWT secret locally, run `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Keep `backend/.env` out of Git.

From the repository root, enter `backend` and apply the existing migrations and generate the Prisma client:

```sh
cd backend
npx prisma migrate deploy --config prisma7.config.ts
npx prisma generate --config prisma7.config.ts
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

Create a player with `POST /auth/register`, then sign in with `POST /auth/login`. Use the returned token as a Bearer token for protected routes. `POST /bets/bet` also requires a UUID in the `Idempotency-Key` header. Reuse that key when retrying the same bet.

## Backend Tests

Run the test commands from `backend`:

| Command | What it runs |
| --- | --- |
| `npm test` | Unit tests with mocked dependencies |
| `npm run test:integration` | Service tests against PostgreSQL |
| `npm run test:e2e` | HTTP tests against NestJS and PostgreSQL |
| `npm run test:all` | All three suites |
| `npm run typecheck:test` | TypeScript check for source and tests |

The unit tests can run without PostgreSQL. For integration and E2E, create a separate local database named `fishka_test`. Open a PowerShell terminal in `backend`, supply your local PostgreSQL credentials, then run:

```powershell
$env:DATABASE_URL = 'postgresql://postgres:YOUR_LOCAL_PASSWORD@127.0.0.1:5432/fishka_test'
npx prisma migrate deploy --config prisma7.config.ts
npm run test:all
```

In Bash, you can set the URL just for the migration command:

```bash
DATABASE_URL='postgresql://postgres:YOUR_LOCAL_PASSWORD@127.0.0.1:5432/fishka_test' npx prisma migrate deploy --config prisma7.config.ts
npm run test:all
```

With a local PostgreSQL URL, the tests automatically select `fishka_test` using the connection settings in `backend/.env` or the current shell. To use a different PostgreSQL server for testing, set `TEST_DATABASE_URL` to a connection URL that points to its `fishka_test` database. Keep the API development terminal separate so it continues using `fishka_dev`.

## Root Scripts

| Command         | Description                   |
| --------------- | ----------------------------- |
| `npm run dev:all` | Start the frontend and API together |
| `npm run dev` | Start the Next.js development server |
| `npm run dev:backend` | Start the NestJS development server |
| `npm run build` | Build for production          |
| `npm run start` | Run the production build      |
| `npm run lint`  | Lint the project with ESLint  |

## Project Structure

- `app/` - App Router pages, layouts, and routes
- `lib/` - Mocked data and utilities (planned)
- `public/` - Static assets
- `backend/` - NestJS API, Prisma schema and migrations, and backend tests

## Planned Routes

| Route                 | Description         | Rendering                      |
| --------------------- | ------------------- | ------------------------------ |
| `/`                   | Home page           | Static                         |
| `/games`              | Games list          | Static with dynamic leaderboard |
| `/games/[slug]`       | Individual game     | Dynamic                        |
| `/games/[slug]/rules` | Game rules          | Static                         |
| `/leaderboard`        | Player leaderboard  | Dynamic                        |
| `/profile`            | User profile        | Dynamic                        |

## Disclaimer

This is an educational project. No real money is involved.
