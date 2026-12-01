import { expect, test } from "@playwright/test";

// Rendered-page checks for the five guide pages. These verify what the static
// suite pins against file bytes, but the way a student's browser sees it.

const pages = [
  "index.html",
  "wellbeing.html",
  "resources.html",
  "support.html",
  "survey.html",
];

const navLabel = 'nav[aria-label="Primary navigation"]';

const SCHEME_PATTERN = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

for (const pagePath of pages) {
  test(`${pagePath} renders without console or page errors`, async ({ page }) => {
    const consoleErrors = [];
    const pageErrors = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) => pageErrors.push(String(error)));

    await page.goto(`/${pagePath}`);

    expect(pageErrors, `uncaught page errors: ${pageErrors.join(" | ")}`).toEqual([]);
    expect(consoleErrors, `console errors: ${consoleErrors.join(" | ")}`).toEqual([]);
  });

  test(`${pagePath} shows one heading with the running label after it`, async ({ page }) => {
    await page.goto(`/${pagePath}`);

    const layout = await page.evaluate(() => {
      const heading = document.querySelector("h1");
      const label = document.querySelector(".edition-line");
      return {
        headings: document.querySelectorAll("h1").length,
        labels: document.querySelectorAll(".edition-line").length,
        labelAfterHeading:
          heading && label
            ? (heading.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING) > 0
            : false,
      };
    });

    expect(layout.headings, "the page should have exactly one h1").toBe(1);
    expect(layout.labels, "the page should have a running label").toBe(1);
    expect(layout.labelAfterHeading, "the running label should follow the heading").toBe(true);
  });

  test(`${pagePath} navigation lists every page and marks itself current`, async ({ page }) => {
    await page.goto(`/${pagePath}`);

    const navLinks = page.locator(`${navLabel} a`);
    expect(await navLinks.count(), "primary navigation should have five links").toBe(5);

    const hrefs = await navLinks.evaluateAll((links) =>
      links.map((link) => link.getAttribute("href")),
    );
    expect([...hrefs].sort(), "navigation should link to all guide pages").toEqual(
      [...pages].sort(),
    );

    const current = page.locator(`${navLabel} a[aria-current="page"]`);
    expect(await current.count(), "exactly one link should be current").toBe(1);
    await expect(current.first()).toHaveAttribute("href", pagePath);
  });

  test(`${pagePath} skip link is the first tab stop and jumps to the main content`, async ({
    page,
  }) => {
    await page.goto(`/${pagePath}`);

    if (test.info().project.name !== "webkit") {
      await page.keyboard.press("Tab");
      await expect(page.locator(".skip-link")).toBeFocused();
    } else {
      // On macOS, Playwright's WebKit inherits the OS "Keyboard Navigation"
      // setting; with it off, Tab from the document body never enters the
      // page. Focus the first tab stop directly instead, then verify the
      // activation behaves.
      await page.locator(".skip-link").focus();
      await expect(page.locator(".skip-link")).toBeFocused();
    }

    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);

    // #main has no tabindex, so browsers differ on where focus lands after the
    // jump. Assert the jump happened (scroll position), not the focus.
    const targetTop = await page.evaluate(
      () => document.getElementById("main").getBoundingClientRect().top + window.scrollY,
    );
    await page.waitForFunction(
      (top) => Math.abs(window.scrollY - top) <= 1,
      targetTop,
      { timeout: 5000 },
    );
  });

  test(`${pagePath} contents rail anchors resolve to elements on the page`, async ({ page }) => {
    await page.goto(`/${pagePath}`);

    const unresolved = await page.evaluate(() =>
      [...document.querySelectorAll('a[href^="#"]')]
        .map((link) => ({
          href: link.getAttribute("href"),
          found: Boolean(document.getElementById(link.getAttribute("href").slice(1))),
        }))
        .filter(({ found }) => !found)
        .map(({ href }) => href),
    );

    expect(unresolved, `in-page anchors without a target: ${unresolved.join(", ")}`).toEqual([]);
  });

  test(`${pagePath} links use https or contact schemes only`, async ({ page }) => {
    await page.goto(`/${pagePath}`);

    const offending = await page.evaluate(
      (schemePattern) => {
        const pattern = new RegExp(schemePattern, "y");
        return [...document.querySelectorAll("a")]
          .map((link) => link.getAttribute("href"))
          .filter((href) => {
            pattern.lastIndex = 0;
            const matches = href && pattern.exec(href);
            if (!matches) return false; // relative or in-page href: fine
            return !["https:", "tel:", "mailto:"].includes(matches[0].toLowerCase());
          });
      },
      SCHEME_PATTERN.source,
    );

    expect(offending, `links with a disallowed scheme: ${offending.join(", ")}`).toEqual([]);
  });

  test(`${pagePath} has no horizontal overflow at mobile and desktop widths`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/${pagePath}`);

    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);
    }
  });

  test(`${pagePath} two-column layout stacks on narrow viewports`, async ({ page }) => {
    await page.goto(`/${pagePath}`);

    const trackCount = () =>
      page.evaluate(() =>
        getComputedStyle(document.querySelector(".page-layout"))
          .gridTemplateColumns.trim()
          .split(/\s+/).length,
      );

    await page.setViewportSize({ width: 1280, height: 800 });
    expect(await trackCount(), "wide viewport should keep the rail beside the text").toBe(2);

    await page.setViewportSize({ width: 600, height: 800 });
    expect(await trackCount(), "narrow viewport should stack to one column").toBe(1);

    await page.setViewportSize({ width: 375, height: 800 });
    expect(await trackCount(), "mobile viewport should stack to one column").toBe(1);
  });
}

test("the guide navigates from page to page through the primary navigation", async ({
  page,
}) => {
  await page.goto("/index.html");

  for (const destination of pages) {
    await page.locator(`${navLabel} a[href="${destination}"]`).click();
    const escaped = destination.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    await expect(page).toHaveURL(new RegExp(`/${escaped}$`));
    const current = page.locator(`${navLabel} a[aria-current="page"]`);
    expect(await current.count(), `current marker on ${destination}`).toBe(1);
    await expect(current.first()).toHaveAttribute("href", destination);
  }
});
