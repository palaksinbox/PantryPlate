# PlatePlan

PlatePlan helps individuals cook with the food they already have. It tracks pantry stock and expiry dates, ranks recipes by what is available and expiring soon, and turns a weekly plan into a list of only what is missing.

## Live demo

**[Open PlatePlan](https://plateplan-w54v.onrender.com/)**

**Plan what you eat, use what you have, buy only what's missing.**

For a summary against the evaluation criteria, see the [project description](docs/project-description.md).

![Week planner](docs/screenshots/planner.png)
## Live demo

**[Open PlatePlan](https://plateplan-w54v.onrender.com/)**
## Features

- **Accounts:** register, log in, stay logged in after a reload, log out. Each user sees only their own data.
- **Pantry:** add, edit and delete food with quantities and expiry dates. Items are labelled expired, expiring soon or fine. Input in kg and litres is converted.
- **Your own ingredients:** 42 shared ingredients, plus any you add yourself.
- **Recipes:** 15 preloaded recipes, plus your own to add, edit and delete. Search by recipe or ingredient.
- **Matching:** recipes are ranked by what you have and what expires soon, and show how much is missing.
- **Week planner:** breakfast, lunch, snack and dinner for each day, with servings.
- **Shopping list:** adds up the week's meals, subtracts the pantry, and moves an item into the pantry when you buy it.
- **Mark as cooked:** takes the ingredients out of the pantry, using the earliest expiry first.
- **Home page:** what to eat today, what to use soon and what to buy.

## Technologies

| Tool | Why |
| --- | --- |
| MongoDB + Mongoose | Recipes, plans and lists are nested data that is read as a whole |
| Express 5 | Small API framework that passes async errors to one handler |
| React 19 + Vite | Component UI with a fast development server |
| Node.js 22 | Runs the API |
| Zod | Checks request data and environment settings |
| Vitest, Supertest, Testing Library | API tests on a real MongoDB, and component tests |

## Architecture

```mermaid
flowchart LR
  UI[React UI] -->|/api/v1| R[Routes + validation]
  R --> S[Services: business rules]
  S --> D[Domain: pure calculations]
  S --> M[Mongoose models]
  M --> DB[(MongoDB)]
```

```
client/src/
  api/          one fetch wrapper with one error type
  components/   shared UI
  hooks/        useLoad: loading, error and retry for a page
  features/     auth, pantry, recipes, planner, shopping
server/src/
  config/       environment and database
  domain/       matching, meals, quantities: no database, easy to test
  middleware/   validation, login check, errors
  modules/      auth, pantry, recipes, planner, shopping
  shared/       small helpers
```

| Collection | Holds | Important index |
| --- | --- | --- |
| `users` | Accounts | Unique email |
| `pantryentries` | Stock per user | Unique user + ingredient + expiry |
| `ingredients` | Ingredients a user added | Unique user + name |
| `recipes` | Preloaded and own recipes, with embedded ingredients and steps | Unique slug for preloaded recipes |
| `mealplans` | One document per user and week, with embedded meals | Unique user + week |
| `shoppinglists` | One document per user and week, with embedded items | Unique user + week |

### The main calculations

- **Match score** = `0.6 × M + 0.4 × E`. M is the share of the recipe's ingredients you have enough of. E is the share of your soon-to-expire ingredients the recipe uses. Expired food never counts. The weights are a choice, not a scientific formula.
- **To buy** = `max(0, needed − available)`, after scaling each meal by servings and adding all meals together.

### API

All paths start with `/api/v1`. Everything except health, register, login and logout needs a login. Every error has the same shape: `{ "error": { "code", "message", "fields"? } }`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | 200 only while the database answers |
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | Accounts |
| GET | `/auth/me` | The logged-in user |
| GET, POST | `/pantry/ingredients` | Shared and own ingredients |
| GET, POST | `/pantry` | List or add stock |
| PATCH, DELETE | `/pantry/:id` | Change or remove stock |
| GET, POST | `/recipes` | Ranked recipes (`?search=`), or add one |
| PUT, DELETE | `/recipes/:id` | Change or remove your own recipe |
| GET | `/meal-plans/:monday` | A week's plan |
| PUT, DELETE | `/meal-plans/:monday/meals/:day/:slot` | Set or clear a meal |
| POST | `/meal-plans/:monday/meals/:day/:slot/cook` | Cook a meal |
| GET | `/shopping-lists/:monday` | A week's list |
| POST | `/shopping-lists/:monday/generate` | Make or update the list |
| POST | `/shopping-lists/:monday/items/:id/buy` | Move an item into the pantry |

## Setup

You need Node.js 22.12 or newer, and MongoDB running locally or in Docker.

```bash
npm install
npm run setup          # creates server/.env with a random secret
docker compose up -d   # only if MongoDB is not already running
```

To use MongoDB Atlas instead, set `MONGODB_URI` in `server/.env`.

## Running it

```bash
npm run dev     # open http://localhost:5173
npm run check   # lint, tests and build
```

The preloaded recipes are added when the server starts. The tests start their own temporary MongoDB, so they never touch your data. Their first run downloads it, which can take a few minutes.

| Problem | Fix |
| --- | --- |
| `Invalid environment settings` | Run `npm run setup` |
| `Could not start: connect ECONNREFUSED` | MongoDB is not running |
| Port 27017 is already in use | MongoDB is already running, so skip the Docker step |
| "We can't reach PlatePlan" in the browser | The API stopped. Check the terminal for the reason |

## Deployment

In production, one Node.js service runs the API and serves the built React app. `render.yaml` describes it for [Render](https://render.com), with the database on [MongoDB Atlas](https://www.mongodb.com/atlas).

1. In Atlas, create a free cluster and a database user. Copy the Node.js connection string and add `plateplan` after `.mongodb.net/`.
2. In Render, choose **New > Blueprint**, connect this repository and paste the connection string as `MONGODB_URI`. The JWT secret is created for you.
3. The first deploy cannot reach the database yet. In the service, open **Connect > Outbound** and add those address ranges under **Network Access** in Atlas.
4. Choose **Manual Deploy**. The service is live when `/api/v1/health` returns `{"status":"ok"}`.

| Problem | Fix |
| --- | --- |
| `Could not connect to any servers` | Add Render's outbound ranges in Atlas |
| `bad auth` | Check the user name and password in `MONGODB_URI` |
| `The client is not built` | Use the build command from `render.yaml` |
| The first visit is slow | Free services sleep when idle and take about a minute to wake |

## Testing

`npm run check` runs 65 server tests and 14 client tests. They cover:

- the whole loop: stock, plan, shopping list, purchase and cooking
- expired food, split stock, scaling and rounding
- buying or cooking twice at the same moment, which must count once
- one user trying to reach another user's pantry, recipes, ingredients or lists
- wrong passwords, forged and expired sessions, bad input and unexpected errors

## Screenshots

| Pantry | Recipes |
| --- | --- |
| ![Pantry](docs/screenshots/pantry.png) | ![Recipes](docs/screenshots/recipes.png) |
| **Shopping list** | **Your own recipe** |
| ![Shopping list](docs/screenshots/shopping.png) | ![Recipe form](docs/screenshots/recipe-form.png) |
| **Home** | **Log in** |
| ![Home](docs/screenshots/home.png) | ![Log in](docs/screenshots/login.png) |

## Decisions

- **Food with different expiry dates is stored separately.** One entry per ingredient would lose a date.
- **Every ingredient has one unit.** Grams cannot be compared with pieces, so stock, recipes and lists must agree.
- **Stock changes are single database updates.** Reading a quantity and saving it back could lose one of two changes made at once.
- **"Today" is worked out in India time.** In UTC, food would be marked expired up to 5.5 hours late.
- **The session is in an httpOnly, SameSite=Strict cookie, not localStorage.** Page scripts cannot read it and other sites cannot send it.
- **Unique indexes decide what is a duplicate.** Looking first would let two requests at the same moment both pass.

## Known limitations

- Own ingredients cannot be renamed or deleted yet.
- The shopping list counts every uncooked meal in the week, including days that have passed, and looks at one week at a time.
- Stock is checked against today's date, not the date of the planned meal.
- Buying and cooking update two collections without a transaction. Errors are undone, but a server crash between the two updates could leave them out of step.
- There is no undo for bought items or cooked meals.
- The time zone is fixed to India.
- There is no password reset or email verification, and login limits reset when the server restarts.
- Login attempts are limited per account and address. Trying many different accounts from one address is not blocked.

## AI development experience

Code0 was used in VS Code, with GitHub Copilot as its provider, for planning, building, debugging, review, test design and mapping the code.

- **Where it helped:** it built the first version of the pantry from a corrected plan, and its Bug Hunter traced a failed form to an empty unit.
- **Where it was wrong:** it rounded half a lemon up to a whole one, left no way back from the pantry page, and said a test was missing when it existed. Its own tests passed while the first pantry add was broken.
- **How it was checked:** the plan was corrected before approval, tests were run with and without the fix, and the pages were tried in a browser.
- **Main lesson:** passing tests are not proof. Use the feature the way a new user would.

## Code0 tasks

| # | Task | Code0 feature | Evidence |
| --- | --- | --- | --- |
| 1 | Plan and build the pantry | Planned mode | [Pull request #1](https://github.com/palaksinbox/PantryPlate/pull/1) |
| 2 | Find why the first pantry add failed | Bug Hunter | [Commit 5ce9476](https://github.com/palaksinbox/PantryPlate/commit/5ce9476) |
| 3 | Review security and the merge | Security Reviewer, PR Reviewer | [Reports](docs/code0-reports.md) |
| 4 | Find missing tests | Test Writer | [Reports](docs/code0-reports.md) |
| 5 | Map the finished code and its history | Functions, Git Tree | [Screenshots](docs/code0-log.md#5-map-the-finished-code-and-its-history) |

![Code0 Functions view of the shopping list module](docs/screenshots/code0-functions.png)

Prompts, corrections, checks and lessons are in the [Code0 usage report](docs/code0-log.md).
