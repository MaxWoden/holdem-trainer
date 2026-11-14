# Online Casino (Virtual Currency)

A Next.js learning project: an online casino that uses a virtual (non-real-money) currency.

## Tech Stack

- [Next.js](https://nextjs.org) 16.2.9 (App Router)
- React 19
- TypeScript
- Tailwind CSS 4
- ESLint

## Getting Started

Requirements: Node.js 20+.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Backend

The NestJS API uses Prisma 7 and PostgreSQL. Use Node.js 22.12+ on the 22.x line, or a newer supported Node.js release. Create a local development database and set DATABASE_URL in backend/.env before running the commands below. Use a PostgreSQL development role that can create Prisma's shadow database.

From the repository root:

    cd backend
    npm ci
    npx prisma migrate dev
    npx prisma generate
    cd ..
    npm run dev:backend

The API listens on http://127.0.0.1:3001 by default and is intended for local development. Bet creation at POST /bets/bet requires an Idempotency-Key UUID header. Reuse that key when retrying the same request.

## Scripts

| Command         | Description                   |
| --------------- | ----------------------------- |
| `npm run dev`   | Start the development server  |
| `npm run build` | Build for production          |
| `npm run start` | Run the production build      |
| `npm run lint`  | Lint the project with ESLint  |

## Project Structure

- `app/` - App Router pages, layouts, and routes
- `lib/` - Mocked data and utilities (planned)
- `public/` - Static assets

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
