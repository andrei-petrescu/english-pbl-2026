# Playwright Browser Testing Design

## Intent

Turn this repository's testing from static file inspection into a proper automated test story. Playwright becomes the single runner for the whole suite: the three existing static test files run under it unchanged in logic (they never open a browser), and a new browser test suite verifies the site the way a student's browser does — rendered, interactive, across all three major browser engines.

The project is a school deliverable and PRODUCT.md promises the pages work for any student, including via keyboard; that promise is only verifiable in a real browser. Separately, the survey must never transmit or retain answers; today that is proven by running `survey.js` in a Node VM sandbox with fake globals. The browser suite proves the same thing behaviorally: a student who fills and submits the form sends nothing and stores nothing.

## Goals

- **One command.** `npm test` runs everything: the three existing static files plus the new browser specs, under one `@playwright/test` runner and one reporter.
- **The static tests survive intact.** The only change to `tests/site.test.mjs`, `tests/survey.test.mjs`, and `tests/deployment.test.mjs` is the import line (`node:test` → `@playwright/test`); every assertion is byte-identical.
- **Browser suite, all pages.** For each of the five pages, rendered in Chromium, Firefox, and WebKit:
  - The page loads with no uncaught page errors and no console errors.
  - Exactly one `<h1>`, with the running label (`.edition-line`) after it.
  - The primary navigation contains all five page links, with `aria-current="page"` on exactly the link for the page loaded.
  - The skip link is the first tab stop; activating it moves to `#main`.
  - Every in-page contents-rail anchor resolves to an element that exists in the rendered document.
  - Outbound links use only `https:` (`tel:` and `mailto:` allowed); no `http://` or `javascript:`. External links are never followed — CI must not depend on WHO, ICHB, or other third parties being reachable.
  - No horizontal overflow at a mobile (375px) and a desktop (1280px) viewport.
  - The layout's existing responsive breakpoints (900px, 560px) behave: the two-column layout stacks on narrow viewports.
- **Navigation journey.** One test per browser: from the index, click through all five nav links in turn; each lands on the right page and the current marker moves.
- **Survey lifecycle, real browser.** Controls are enabled after load (the server-rendered defaults are `disabled`); clicking submit shows the confirmation status ("Nothing was sent or saved"), clears the answers, and moves focus to the status. The same outcome is reachable entirely by keyboard.
- **Survey privacy, real browser.** After the page has loaded, no network request of any kind may fire, and `localStorage`/`sessionStorage` must be empty after a submission. Plus a no-JavaScript context (`javaScriptEnabled: false`): fields and button stay disabled, the status stays hidden, and the `<noscript>` note is visible — the "not submittable without JavaScript" promise, verified in an actual browser.
- **CI gate.** The deploy workflow gains a `test` job that runs the full suite, and the deploy job gains `needs: test` — a broken site cannot reach the live Pages URL.

## Non-goals

- No visual regression or screenshot-golden testing (a separate effort).
- No following of external links and no crawling.
- No changes to the site's content, HTML, CSS, or `survey.js`. The existing `data-survey-*` attributes are sufficient as test hooks; if a gap is found, it is reported, not silently patched.
- No TypeScript in the tests — plain ESM JavaScript, matching the site's stack.
- No new triggers on the deploy workflow and no branch-protection changes.
- No re-assertion of what the static suite already pins against file bytes (exact href sets, section-id spellings); the browser suite re-verifies *rendered* behavior, not markup text.

The one tension in the list above: "no horizontal overflow" is a goal while "no site changes" is a non-goal. The existing responsive breakpoints carry deliberate overflow guards (single-column `minmax(0, 1fr)` grids, `min(100% - 2rem, …)` container widths, `clamp()` heading sizes), so the check is expected to pass as-is. If it does not, the failure is a genuine layout finding to report to the partner; a site fix would be a separate request, not part of this work.

## Constraints

- The site remains plain static files. The test infrastructure may add exactly one dependency: `@playwright/test` (plus its browser downloads). No build step, no other runtime or dev dependency.
- `tests/deployment.test.mjs` pins the exact shapes of `.github/workflows/deploy-pages.yml` (the `on:` block, permissions, concurrency, action versions, staging `cp` commands, artifact path). The workflow edit must keep every pattern it asserts. Verified against the file: the `on:`, `permissions:`, `concurrency:` sections and the deploy job's step bodies stay untouched; only the `jobs:` section grows.
- `npm ci` in CI requires a committed `package-lock.json`.
- The test web server serves only website files — the same set the deploy stages (the five HTML pages, `styles.css`, `survey.js`, `assets/`) — and nothing repository-only.

## Approaches

- **A. Two suites, side by side** (rejected): leave the `node:test` files untouched and add an independent Playwright configuration. Two frameworks, two failure formats, and a `npm test` that shells out to two runners — a less presentable story.
- **B. One runner for everything (selected):** `@playwright/test` runs all of it. The static files run under it without a browser (tests that never request a page fixture launch no browser); only the import line changes. One command, one reporter. The accepted cost: each static test re-runs once per browser project (×3) — they take milliseconds, and the unified story is worth it.
- **C. Survey-only browser suite** (rejected after initial preference): smallest change, but the four content pages would have no browser verification at all — a half story that does not meet the intent above.

## Implementation

### `package.json` (new, repository root)

`private`, `"type": "module"`, single devDependency `@playwright/test`, `engines: node >= 20`. Scripts: `test` → `playwright test`, `test:e2e` → the browser specs only (convenience), `report` → `playwright show-report`. The lock file is committed.

### Static tests

Import swap only, in each of `tests/site.test.mjs`, `tests/survey.test.mjs`, `tests/deployment.test.mjs`: `import test from "node:test"` → `import { test } from "@playwright/test"`.

### Browser tests (new, `tests/e2e/`)

- `site.spec.js` — the per-page checks from Goals, parametrized over the five pages, plus the nav click-through journey.
- `survey.spec.js` — survey lifecycle, keyboard-only submission, no-network, no-storage, and the no-JavaScript context.
- `server.mjs` — a ~40-line zero-dependency `node:http` static server. Serves the website-file whitelist from the repository root (path-traversal safe), maps content types for `.html`/`.css`/`.js`/`.ttf`, returns index for `/`, answers `/favicon.ico` with an empty 204 (keeps the console-error assertion clean), and 404s everything else.

### `playwright.config.js` (new, root)

`testDir: "tests"` (picks up the static `.test.mjs` files and the `e2e/*.spec.js` specs; `server.mjs` is excluded by the default name match). `webServer` starts `server.mjs` on port 4173 with `reuseExistingServer` outside CI. Three projects: Chromium, Firefox, WebKit. 10s test timeout. Reporter and result-directory settings are the builder's call; `test-results/` and `playwright-report/` are git-ignored either way.

### CI — `.github/workflows/deploy-pages.yml`

Add a `test` job (ubuntu-latest: checkout, `actions/setup-node` with Node 24, `npm ci`, `npx playwright install --with-deps`, `npm test`) and add `needs: test` to the deploy job. Triggers, permissions, concurrency, and the deploy step bodies are unchanged, so the workflow's own lint test keeps passing.

### Documentation and git-keep

README gains a short **Testing** section (install, one command, what it proves). `.gitignore` gains `test-results/` and `playwright-report/`.

## Left to the builder

- The exact `@playwright/test` version pin (latest stable; must support Node 24 in CI and the local Node 26).
- Precise assertion mechanics where this document is deliberately loose: how to verify the skip-link jump (hash change vs scroll position — the `#main` target has no tabindex, so cross-browser focus behavior must not be asserted), the tab-walking cap for keyboard tests, and console-error filtering.
- The web server port (4173 assumed; avoid collisions) and its content-type table.
- Reporter configuration and result directories.
- Test ordering/independence so the suite is stable under the runner's parallel workers.
- The suite is run from the repository root: the static tests use repo-relative file paths (`index.html`, `.github/workflows/…`), the same contract as today's `node --test` usage. The README must say so.

## Verification

- Locally: `npm test` — every static test and every browser spec green across Chromium, Firefox, and WebKit, including the no-JavaScript context.
- The workflow-lint test still passes after the YAML edit, proving the constraint held.
- Push a branch: the `test` job runs green in Actions before the deploy job is eligible.
- The generated HTML report (`npm run report`) is the visual artifact for the project's test story.
