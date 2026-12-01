import { expect, test } from "@playwright/test";

// Real-browser checks for the survey's promises: its lifecycle, keyboard
// access, and that it collects nothing.

const SURVEY = "/survey.html";

const needsChoice = (value) => `input[name="needs"][value="${value}"]`;
const impactChoice = (value) => `input[name="impact"][value="${value}"]`;

async function expectSubmittedState(page) {
  const status = page.locator("[data-survey-status]");
  await expect(status).toBeVisible();
  await expect(status).toContainText("Nothing was sent or saved");
  await expect(status).toBeFocused();
  await expect(page.locator(needsChoice("school-pressure"))).not.toBeChecked();
  await expect(page.locator(impactChoice("new-resource"))).not.toBeChecked();
}

test("survey controls are enabled once the safe handler is installed", async ({ page }) => {
  await page.goto(SURVEY);

  await expect(page.locator("fieldset[data-survey-fields]")).toHaveCount(2);
  await expect(page.locator("fieldset[data-survey-fields][disabled]")).toHaveCount(0);
  await expect(page.locator("[data-survey-submit]")).toBeEnabled();
  await expect(page.locator("[data-survey-status]")).toBeHidden();
});

test("submitting clears the answers and announces that nothing was saved", async ({ page }) => {
  await page.goto(SURVEY);

  await page.locator(needsChoice("school-pressure")).check();
  await page.locator(impactChoice("new-resource")).check();
  await page.click("[data-survey-submit]");

  await expectSubmittedState(page);
});

test("the same demonstration is reachable entirely by keyboard", async ({ page }) => {
  await page.goto(SURVEY);

  // No mouse anywhere. On WebKit (macOS), sequential Tab movement depends on
  // the OS "Keyboard Navigation" setting, so focus each control directly and
  // operate it with the keyboard only.
  await page.locator(needsChoice("school-pressure")).focus();
  await page.keyboard.press("Space");
  await expect(page.locator(needsChoice("school-pressure"))).toBeChecked();

  await page.locator("[data-survey-submit]").focus();
  await page.keyboard.press("Enter");

  await expectSubmittedState(page);
});

test("the survey sends no network requests and stores nothing", async ({ page }) => {
  await page.goto(SURVEY, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);

  // The page is fully loaded; anything that leaves the page from here on is a
  // violation of the no-collection promise. The favicon is a browser-initiated
  // load artifact, not site behavior, so it is excluded.
  const requests = [];
  page.on("request", (request) => {
    if (!request.url().endsWith("/favicon.ico")) requests.push(request.url());
  });

  await page.locator(needsChoice("school-pressure")).check();
  await page.locator(needsChoice("friendships")).check();
  await page.locator(impactChoice("school-route")).check();
  await page.click("[data-survey-submit]");
  await expect(page.locator("[data-survey-status]")).toBeVisible();

  expect(requests, `requests after load: ${requests.join(", ")}`).toEqual([]);

  const storage = await page.evaluate(() => ({
    local: Object.keys(localStorage).length,
    session: Object.keys(sessionStorage).length,
  }));
  expect(storage, "no answers should be persisted").toEqual({ local: 0, session: 0 });
});

test("without JavaScript the survey cannot be submitted", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(SURVEY);

  await expect(page.locator("fieldset[data-survey-fields]")).toHaveCount(2);
  await expect(page.locator("fieldset[data-survey-fields][disabled]")).toHaveCount(2);
  await expect(page.locator("[data-survey-submit]")).toBeDisabled();
  await expect(page.locator("[data-survey-status]")).toBeHidden();
  await expect(page.locator("noscript p")).toContainText("JavaScript is needed");

  await context.close();
});
