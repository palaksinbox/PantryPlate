# Code0 log

Code0 (CodeZero) was used through its VS Code extension with GitHub Copilot. The exact model is not shown in Auto mode.

## 1. Plan and build the pantry module (23 Dec 2026)

- **Task:** Store what a user has at home, with quantities and expiry dates.
- **Code0 feature:** Planned mode
- **Prompt:** "Plan a pantry module that follows the structure of server/src/modules/auth", followed by rules for units, expiry dates, merging, ownership and tests.
- **What Code0 gave me:** A plan, then the pantry API, the pantry page and 19 new tests.
- **What I verified myself:** I ran `npm run check`: 38 server and 6 client tests passed.
- **What I changed or rejected:** The first plan was sent back before approval. "Today" had to use India time instead of UTC, a clashing edit had to return a clear 409 error, a malformed id had to return 404, and the client had to load the ingredient list from the API. After the build, half pieces, navigation and the ingredient units were corrected in commit 7df12f1.
- **Outcome:** A working pantry, merged into `main`.
- **Evidence:** [Pull request #1](https://github.com/palaksinbox/PantryPlate/pull/1), [pantry screenshot](screenshots/pantry.png)

## 2. Find why the first pantry add failed (23 Dec 2026)

- **Task:** Adding an item failed on a fresh page if the dropdowns were not touched.
- **Code0 feature:** Bug Hunter
- **Prompt:** "On `/pantry` after fresh load, entering quantity 500 for the default ingredient and submitting without touching dropdowns returns 'Please check the highlighted fields' and does not save. Find exact root cause and report the smallest fix plus a focused test suggestion."
- **What Code0 gave me:** The page selected a default ingredient but left the unit empty. The dropdown showed `g`, but the request sent `unit: ""`. It wrote a failing test and a two-line fix.
- **What I verified myself:** I removed the fix with `git stash` and saw the new test fail (1 failed, 6 passed). I restored it and all 7 passed.
- **What I changed or rejected:** Nothing. The server was right to reject an empty unit, so only the page changed.
- **Outcome:** The first add works, and a test covers it. The 44 earlier tests had missed the bug because the page test always chose a unit by hand.
- **Evidence:** [Commit 5ce9476](https://github.com/palaksinbox/PantryPlate/commit/5ce9476)

## 3. Security review (23 Dec 2026)

- **Task:** Check that users can only reach their own data, and that buying or cooking twice counts once.
- **Code0 feature:** Security Reviewer
- **Prompt:** TODO
- **What Code0 gave me:** TODO
- **What I verified myself:** TODO
- **What I changed or rejected:** TODO
- **Outcome:** TODO
- **Evidence:** TODO
