# english-pbl-2026
Site for Emily's english PBL project for 2026

## GitHub Pages

After deployment, the site will be available at
<https://andrei-petrescu.github.io/english-pbl-2026/>.
Before the first deployment, enable Pages in the repository settings: open
**Pages** and select **GitHub Actions** as the build and deployment source.
After that, pushes to `main` deploy the site automatically. You can also start
a deployment from the **Actions** tab.

This repository is public, including its source and history. Do not commit
private or identifying student information.

## Testing

The site is tested with [Playwright](https://playwright.dev). Run from the
repository root (the static tests read files with root-relative paths):

```sh
npm install
npx playwright install   # one-time browser download
npm test
```

`npm test` runs the whole suite under a single Playwright runner: the static
contract tests for the pages, the survey, and the deploy workflow, plus browser
specs rendered in Chromium, Firefox, and WebKit that verify the pages a student
would see — loading, navigation, keyboard access, responsive layout, and the
survey's promise to send and store nothing (including with JavaScript off).
`npm run report` opens the generated HTML report.

In CI, the deploy workflow runs the same suite in a `test` job before the
deploy job. The workflow is gated to feature/fix work: a PR named `feat:` or
`fix:` runs the `test` job (giving the PR a CI check) and only a passing
`test` job permits the `deploy` job. Chores, docs, and tests-only PRs skip the
gate and get no CI check, so a *broken* site only reaches the live Pages URL
via a `feat:`/`fix:` PR whose tests pass — never one whose tests fail.
