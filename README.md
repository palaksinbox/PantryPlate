# PlatePlan

PlatePlan helps students and individuals cook with the food they already have. It will track pantry stock and expiry dates, rank recipes by what is available, and turn a weekly plan into a list of only what is missing.

**Status:** accounts are working. The pantry, recipes, planner and shopping list are next.

## Features

- Create an account, log in, stay logged in after a reload, and log out.

<!-- Add one line per feature once it works. Do not list planned features. -->

## Technologies

| Tool | Why |
| --- | --- |
| MongoDB + Mongoose | Recipes and weekly plans are nested data that is read as a whole |
| Express 5 | Small API framework that passes async errors to one handler |
| React 19 + Vite | Component UI with a fast development server |
| Node.js 22 | Runs the API |
| Zod | Checks request data and environment settings |
| Vitest, Supertest, Testing Library | API tests on a real MongoDB, and component tests |

## Architecture

```mermaid
flowchart LR
  UI[React UI] -->|/api/v1| R[Routes + validation]
  R --> C[Controller]
  C --> S[Service: business rules]
  S --> M[Mongoose model]
  M --> DB[(MongoDB)]
```

```
client/src/
  api/          one fetch wrapper with one error type
  components/   shared UI
  features/     one folder per feature
server/src/
  config/       environment and database
  middleware/   validation, login check, errors
  modules/      one folder per feature: routes, controller, service, model, schema
  shared/       AppError
```

Every API error has the same shape: `{ "error": { "code", "message", "fields"? } }`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/v1/health` | 200 only while the database answers |
| POST | `/api/v1/auth/register` | Create an account and log in |
| POST | `/api/v1/auth/login` | Log in |
| POST | `/api/v1/auth/logout` | Log out |
| GET | `/api/v1/auth/me` | The logged-in user |

## Setup

You need Node.js 22.12 or newer, and either Docker or your own MongoDB.

```bash
npm install
npm run setup          # creates server/.env with a random secret
docker compose up -d   # starts MongoDB
```

Without Docker, set `MONGODB_URI` in `server/.env` to a local MongoDB or an Atlas connection string.

## Running it

```bash
npm run dev     # open http://localhost:5173
npm run check   # lint, tests and build
```

The tests start their own temporary MongoDB, so they never touch your data. The first run downloads it, which can take a few minutes.

| Problem | Fix |
| --- | --- |
| `Invalid environment settings` | Run `npm run setup` |
| `Could not start: connect ECONNREFUSED` | MongoDB is not running: `docker compose up -d` |
| "We can't reach PlatePlan" in the browser | The API stopped. Check the terminal for the reason |

## Screenshots

![Log in screen](docs/screenshots/login.png)

## Decisions

- **The session is in an httpOnly, SameSite=Strict cookie, not localStorage.** Page scripts cannot read it and other sites cannot send it.
- **The database's unique index decides whether an email is taken.** Looking it up first would let two sign-ups at the same moment both pass.
- **Wrong password and unknown email give the same answer.** Login does not reveal who has an account.
- **There is no repository layer.** Mongoose models already do that job in an app this size.

## Known limitations

- There is no password reset or email verification.
- Logging out clears the cookie in that browser. A copied cookie would stay valid for up to 7 days.
- Login limits are kept in memory, so they reset when the server restarts.
- Registering with a used email says so, which reveals that the account exists.

## AI development experience

The day 1 foundation (project setup, accounts, error handling and tests) was written with Claude.

<!-- Describe your Code0 use here: where it helped, where it was wrong, what you checked. -->

## Code0 tasks

<!-- 3-5 short summaries of real tasks, each linking to docs/code0-log.md -->
