# PlatePlan: project description

PlatePlan is a web app for individuals who want to waste less food and shop with a plan. It records what is in the pantry and when it expires, ranks recipes by what can be cooked now, plans the week, and lists only what still has to be bought. Buying an item adds it to the pantry, and cooking a meal takes it out, so the stock stays correct.

It is built with MongoDB, Express, React and Node.js.

## Technical skills and implementation (25%)

- **Frontend:** React pages for the pantry, recipes, planner, shopping list and home, with loading, empty and error states. They work on phones and desktops.
- **Backend:** an Express REST API with checked input, one error format and login protection on all user data.
- **Database:** six MongoDB collections. Recipes embed their ingredients because they are read together. Unique indexes prevent duplicates.
- **Security:** hashed passwords, a session cookie that page scripts cannot read, login limits, security headers, and queries limited to the logged-in user.
- **Personal data:** users add their own ingredients and recipes, which only they can see.

## Code quality and maintainability (20%)

- Each feature has its own folder on the server and in the client.
- Routes handle requests, services hold the rules, and models handle the data.
- The main calculations are three short files in `server/src/domain`, with no database code.
- ESLint, the tests and the build run with one command: `npm run check`.

## Problem-solving (15%)

| Problem | Solution |
| --- | --- |
| The same food is bought on different dates | One entry per expiry date, added together when matching |
| Grams cannot be compared with pieces | Every ingredient has one unit, and kg and litres are converted |
| A useful recipe order | 60% what is available, 40% what expires soon |
| Two clicks on Bought or Mark as cooked | The database accepts only the first |
| Food wrongly shown as fresh after midnight in India | Today's date is worked out in India time |
| Two meals need the same ingredient | Needs are added up before the pantry is subtracted |

## AI tool usage (15%)

Code0 was used for five tasks: planning and building the pantry, finding a bug, reviewing security, finding missing tests, and mapping the finished code. The [Code0 usage report](code0-log.md) gives the prompts, what was corrected, how each result was checked, and where Code0 was wrong.

The clearest example: 44 tests passed while the first pantry add was broken for every new user. Bug Hunter found the cause, and a new test now covers it.

## Functionality and testing (10%)

- 65 server tests run against a real MongoDB, and 14 client tests run against the pages.
- One test follows the whole loop: stock, plan, shopping list, purchase and cooking.
- Others cover simultaneous clicks, expired food, bad input and attempts to reach another user's data.

## Repository and documentation (10%)

The [README](../README.md) covers features, architecture, API, setup, deployment, screenshots, decisions and known limitations.

## Understanding the implementation (5%)

What happens when a meal is marked as cooked:

1. The page calls the cook address for that day and meal. The user is read from the login cookie.
2. The recipe is scaled to the planned servings.
3. The pantry is checked. If something is short, nothing changes and the user sees what is missing.
4. The meal is marked as cooked only if it was not already, so a second click does nothing.
5. The food is taken from the pantry, earliest expiry first. Expired food is never used.

The main trade-off is that steps 4 and 5 update two collections without a transaction. Errors are undone, but a server crash between the two could leave them out of step.
