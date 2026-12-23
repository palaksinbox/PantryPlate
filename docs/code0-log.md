# Code0 usage report

Code0 (CodeZero) was used in VS Code, with GitHub Copilot as its provider. The exact model is not shown in Auto mode.

## Summary

Code0 was used for five tasks, from planning a feature to reviewing it and mapping the finished code. It was fast and followed the project's structure well. Its main weakness was that its own tests passed while real problems remained, so every result was checked separately.

| # | Task | Code0 feature | Result | Evidence |
| --- | --- | --- | --- | --- |
| 1 | Plan and build the pantry | Planned mode | Merged after corrections | [Pull request #1](https://github.com/palaksinbox/PantryPlate/pull/1) |
| 2 | Find a bug in the add form | Bug Hunter | Cause found, fixed and tested | [Commit 5ce9476](https://github.com/palaksinbox/PantryPlate/commit/5ce9476) |
| 3 | Review security and the merge | Security Reviewer, PR Reviewer | No data leaks found, one test gap noted | [Reports](code0-reports.md) |
| 4 | Find missing tests | Test Writer | Three suggestions, checked against the code | [Reports](code0-reports.md) |
| 5 | Map the finished code and its history | Functions, Git Tree | Shopping list's dependencies confirmed | [Screenshots](#5-map-the-finished-code-and-its-history) |

**Scope:** this report covers only the work done with Code0. It built the first version of the pantry. The login, recipes, planner and shopping list were not built with it.

## How it fitted into the work

```mermaid
flowchart LR
  P[Ask for a plan] --> C[Correct the plan]
  C --> A[Approve]
  A --> B[Code0 builds on its own branch]
  B --> T[Run tests, try in browser]
  T --> F[Fix what the tests missed]
  F --> M[Merge]
```

- **Planned mode** was used for the feature, so nothing was written before the plan was approved.
- **A separate branch** kept `main` working while the pantry was built.
- **"Report only, do not edit"** was added to the review prompts, so reviews could not change the code.

## 1. Plan and build the pantry

**Task.** Store what a user has at home, with quantities, units and expiry dates.

**Prompt.** "Plan a pantry module that follows the structure of server/src/modules/auth", with rules for units, expiry dates, merging, ownership and tests.

**What Code0 did.** It wrote a plan and asked whether users should be able to add their own ingredients. The answer was to start with a shared list. It then built the API, the page and 19 tests: 15 files and 691 added lines.

**What was corrected before approval**

| First plan | Problem | Correction |
| --- | --- | --- |
| Expiry stored at UTC midnight | "Today" could be a day behind in India until 5:30 am | Store a plain date and work out today in India time |
| No rule for clashing edits | Matching another entry's date could fail with a general error | Return a clear 409 message |
| Malformed ids not covered | Could cause a server error | Return 404 |
| Ingredient list source unclear | Server and page copies could drift apart | The page loads it from the API |

**What was corrected after the build** ([commit 7df12f1](https://github.com/palaksinbox/PantryPlate/commit/7df12f1))

- Half a lemon was saved as a whole one.
- The home page always said the pantry was empty.
- The pantry page had no way back and no log out.
- An outdated Mongoose option filled the test output with warnings.

**Checked by.** `npm run check` passed with 38 server and 6 client tests. Trying the pages in a browser showed the problems above, which the tests had not.

**Outcome.** The pantry was merged into `main`. Users can now also add their own ingredients, which was built later without Code0.

## 2. Find a bug in the add form

**Task.** On a fresh page, adding an item without touching the dropdowns failed with "Please check the highlighted fields", and nothing was highlighted.

**Prompt.** "Find exact root cause from the current client/server code and report the smallest fix plus a focused test suggestion."

**What Code0 found.** The page chose a default ingredient but left the unit empty. The dropdown showed `g`, while the request sent `unit: ""`. The server was right to reject it.

**The fix.** Two lines in `PantryPage.jsx`, plus a test that adds an item without touching the dropdowns. This took Code0 5 minutes 25 seconds.

**Checked by.** The fix was removed with `git stash`, and the new test failed: 1 failed, 6 passed. With the fix restored, all 7 passed.

**Why it matters.** All 44 earlier tests had passed. The page test always chose a unit by hand, so it never did what a new user does first.

## 3. Review security and the merge

**Task.** Check that users can reach only their own data, and that buying or cooking twice counts once.

**Prompt.** "Can a user reach another user's pantry, ingredients, recipes, plans or shopping lists? Does buying or cooking twice count once?"

**What Code0 found.** Security Reviewer found no access between users and no double counting. It noted that no test checks another user's pantry list directly. PR Reviewer found no problems.

**How far to trust it**

- Code0 first said there was no test for using another user's ingredient. There is one, in `server/tests/workflow.test.js`.
- PR Reviewer read commit f89f1ed, the pantry merge. Its result does not cover the recipes, planner or shopping list.
- `npm run check` passed with 64 server and 14 client tests at the time.

**Outcome.** No code was changed. The missing pantry list test is a known gap.

## 4. Find missing tests

**Task.** Find the most useful missing tests for the calculations in `server/src/domain`.

**Prompt.** "Suggest the 3 most valuable missing tests for server/src/domain, with the expected result of each."

| Suggestion | Compared with the code | Decision |
| --- | --- | --- |
| Accept 1.5 pieces, reject 1.25 | Halves and other fractions are already tested through the API | Not needed now |
| Convert kg to g and litres to ml | kg is tested exactly, litres are not | Useful next step |
| A recipe with no ingredients scores 0 | The API rejects such a recipe, so it cannot happen | Rejected |

**Outcome.** No tests were added. One suggestion is worth doing next.

## 5. Map the finished code and its history

**Task.** See how the shopping list connects to the rest of the app, and how the work reached `main`.

**Setup.** The repository was added to Code0, which lists it as available on this machine and in the graph.

![The repository in Code0's Files view](screenshots/code0-files.png)

### Functions

![Functions view of the shopping module](screenshots/code0-functions.png)

**What it showed.** Requests arrive at `shopping.routes.js` and go to `shopping.service.js`, which uses eight other files. They include the pantry, planner and ingredient services and the shared calculations in `matching.js` and `meals.js`.

**Compared with the code.** All eight files match the imports in `shopping.service.js`, and the three routes are correct.

**Limits**

- `app.js` is drawn as something the routes go through. In the code it is the other way round: `app.js` loads the routes.
- Several modules showed "Could not name this", so they had to be recognised by their folder.
- The view shows which files are connected, not the order in which functions run.

**Why it is useful.** The shopping list depends on the pantry, planner and ingredients. A change to any of those can affect it, so its tests should be run too.

### Git Tree

![Git Tree with the pantry branch merged into main](screenshots/code0-git-tree.png)

**What it showed.** The pantry was built on its own branch and joined `main` through pull request #1. The later features were added in one commit.

**Outcome.** No code was changed. The views confirmed the structure described in the README.

## What worked and what did not

| Worked well | Needed care |
| --- | --- |
| Copying the structure of the login module | Tests that matched its own code but not real use |
| Atomic database updates that keep both of two simultaneous adds | Details nobody asked about, such as half pieces |
| Tracing a symptom to its exact cause | Claims about which tests exist |
| Running three specialists at once, in 47 seconds | Reviews that covered less than the whole app |
| Showing which files a module depends on | The direction of some links, and modules it could not name |

## Lessons

1. **Correct the plan, not the code.** Changing "UTC" in a plan takes one sentence. Changing it after the build touches the database, the API and the tests.
2. **Passing tests are not proof.** Use the feature the way a new user would.
3. **See a test fail once.** A test that has never failed may not test anything.
4. **Check what a review covered** before relying on it.

## How Code0's features fit this project

### Used

| Feature | What it was used for |
| --- | --- |
| Planned mode | Agreeing the pantry design before any code was written |
| Own branch per plan | Keeping `main` working during the pantry build |
| Bug Hunter | Tracing the failed form to an empty unit |
| Security Reviewer | Checking access between users, and double buying and cooking |
| PR Reviewer | Reviewing the pantry merge |
| Test Writer | Suggesting missing tests for the calculations |
| Functions | Seeing what the shopping list depends on |
| Git Tree | Reviewing the branch, the merge and the commit history |

### Not used, and where it would have helped

The recipes, matching, planner and shopping list were built without Code0. Looking back, these features would have suited that work:

| Feature | Where it would have helped |
| --- | --- |
| Planned mode, one phase at a time | The planner and shopping list depend on each other. A plan with phases for recipes, planner, shopping and cooking would have settled the order and the shared rules first. |
| Code Graph | Allowing own ingredients changed the pantry, recipes and shopping list together. The graph could have shown everything that depends on the ingredient list before the change. |
| Test Writer before the code | Scaling, rounding and earliest-expiry-first have clear expected results, so their tests could have been written first. |
| PR Reviewer on each feature | The later features went to `main` in one commit. A pull request for each would have given smaller, more useful reviews. |
| A project skill | The rules repeated in prompts, such as "take the user from the session" and "store only g, ml or piece", could be saved once as a skill in `.agents/skills`. |
| Session Usage | Comparing the time and tokens spent on building and on reviewing. |

### Not needed

- **Git Helper:** there were no merge conflicts.
- **Coffee mode:** it works without stopping to ask, and each step here needed checking.
- **Multi-repo context:** the project is a single repository.

## Next steps with Code0

1. Use Test Writer to add the two known missing tests: litres to ml, and another user's pantry list.
2. Use Planned mode to let users delete their own ingredients, after checking the Code Graph for what uses them.
