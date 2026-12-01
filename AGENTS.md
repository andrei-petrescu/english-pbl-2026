# AGENTS.md

Rules for AI agents working in this repository.

## What this project is

A multi-page, **static** student well-being guide (plain HTML, CSS, and JavaScript — no build step, no framework) built for a school project. Users are teenage students at ICHB, Romania. The public site deploys to GitHub Pages via the `deploy-pages.yml` workflow; the repo is public.

## Committed context

- `PRODUCT.md` — product purpose, users, capabilities, and constraints. Read it before changing page content or the survey.
- `DESIGN.md` — the design system (colors, typography, layout, components, do's and don'ts).
- `README.md` — deployment and testing notes.

## Hard rules

1. **Privacy.** Never add or commit real student names, contact details, free-text disclosures, or any identifying information. The repository is public.
2. **The survey must collect nothing.** It is a local demonstration only: the form must be cleared and announce that nothing was sent or stored. Do not add persistence, network calls, analytics, or cookie storage — with or without JavaScript. If a real survey is ever needed, it requires separate approval and a new implementation, not a change to this prototype.
3. **No school endorsement.** Do not imply ICHB endorses this prototype, and do not present general school contact channels as private counselling.
4. **New files must be registered for deployment.** The Pages workflow (`deploy-pages.yml`) copies an explicit list — `*.html`, `styles.css`, `survey.js`, and `assets/`. If you add a new page, script, style, or asset, add it to that `cp` step in the same change, or the site deploys without it (the tests check the exact `cp` lines, so an unregistered file will fail CI).
5. **The CI gate runs on feature/fix PRs and their merges.** The deploy workflow triggers on `push` to `main` *and* `pull_request`, and its `check-deploy` gate requires a `feat:` or `fix:` prefix — on the commit message for pushes, on the PR title for pull requests. So a PR named `feat:`/`fix:` gets a green/red CI check **before** you merge (the `test` job runs, then only a passing `test` job gates the `deploy` job). Chores, docs, and tests-only PRs skip the gate by design and therefore get no CI check — name them `feat:` or `fix:` if you want CI to verify them. A PR that *deletes* or *renames* the gate, or the `test` job, is the one change that should be reviewed by hand.
6. **Support information must stay source-attributed.** Support and health details can change; keep the cited sources (see `PRODUCT.md`) and flag any change so it can be rechecked before publication.
7. **Design.** Follow `DESIGN.md`: paper-first palette, no shadows/gradients/rounded cards, no dashboard patterns, page labels *below* h1, visible keyboard focus, semantic headings, and no new student-data questions.
8. **Accessibility.** The site must work with keyboard navigation and assistive technology. Preserve the tested behaviors (loading, navigation, keyboard access, responsive layout) in `tests/e2e/`.

## Working conventions

- **Test-driven development.** For any behavior change or new feature: write or update the failing test first (in `tests/`), confirm it fails, then implement the minimum code to make it pass, and re-run the whole suite with `npm test`. The static contract tests (site, survey, deployment) plus browser specs on Chromium, Firefox, and WebKit are part of CI; a broken site cannot be deployed.
- **Never commit directly on `main`.** Work on a feature branch and merge into `main` (e.g., via pull request), so the suite runs in CI before the site is deployed to GitHub Pages.
- **Keep it static.** Do not introduce a framework, build step, or runtime dependencies unless explicitly requested.
- **Keep the design spec current.** When a deliberate design change is made, update `DESIGN.md` in the same change.
- **No new files in `playwright-report/` or `test-results/`** — they are generated artifacts; tests are run, their output is inspected, and they are left uncommitted.
