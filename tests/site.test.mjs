import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "@playwright/test";

const pages = [
  "index.html",
  "wellbeing.html",
  "resources.html",
  "support.html",
  "survey.html",
];

const navPages = ["index.html", "resources.html"];

test("each guide page links to the two nav pages and marks itself current when linked", () => {
  for (const page of pages) {
    assert.ok(existsSync(page), `${page} should exist`);

    const html = readFileSync(page, "utf8");
    const navigation = html.match(
      /<nav\b[^>]*aria-label=["']Primary navigation["'][^>]*>([\s\S]*?)<\/nav>/i,
    );
    assert.ok(navigation, `${page} should have primary navigation`);

    const navContent = navigation[1].replace(/<!--[\s\S]*?-->/g, "");
    const links = [...navContent.matchAll(/<a\b([^>]*)>/gi)].map(([, attrs]) => ({
      href: attrs.match(/\bhref=["']([^"']+)["']/i)?.[1],
      current: attrs.match(/\baria-current=["']([^"']+)["']/i)?.[1],
    }));

    assert.deepEqual(
      links.map(({ href }) => href).sort(),
      [...navPages].sort(),
      `${page} should link to Start here and Interviews`,
    );

    const current = links.filter(({ current }) => current === "page");
    if (navPages.includes(page)) {
      assert.equal(current.length, 1, `${page} should mark its own nav link current`);
      assert.equal(current[0].href, page, `${page} should mark its own link current`);
    } else {
      assert.equal(current.length, 0, `${page} is not in the nav and should not mark a link current`);
    }
  }
});

test("each article page places its running label after the main heading", () => {
  // resources.html carries a single 'Interviews' heading with no running label.
  const labeledPages = ["index.html", "wellbeing.html", "support.html", "survey.html"];

  for (const page of labeledPages) {
    const html = readFileSync(page, "utf8");
    const headingIndex = html.indexOf("<h1");
    const labelIndex = html.indexOf('class="edition-line"');

    assert.notEqual(headingIndex, -1, `${page} should have a main heading`);
    assert.notEqual(labelIndex, -1, `${page} should have a running label`);
    assert.ok(
      headingIndex < labelIndex,
      `${page} should place its running label after the main heading`,
    );
  }
});

test("the design system is defined by the self-hosted Newsreader face", () => {
  assert.ok(existsSync("styles.css"), "styles.css should exist");
  const css = readFileSync("styles.css", "utf8");

  assert.match(css, /url\(["']assets\/Newsreader-Regular\.ttf["']\)/, "regular Newsreader should be self-hosted");
  assert.match(css, /url\(["']assets\/Newsreader-SemiBold\.ttf["']\)/, "semibold Newsreader should be self-hosted");
  for (const file of ["Newsreader-Regular.ttf", "Newsreader-SemiBold.ttf"]) {
    assert.ok(existsSync(`assets/${file}`), `assets/${file} should exist`);
  }
  assert.doesNotMatch(css, /https?:\/\/[^"']*fonts\.(googleapis|gstatic)\.com/, "styles should not load fonts from a webfont service");
});

test("page contents links target the sections they name", () => {
  const contents = {
    "index.html": [
      "approach-relationships",
      "be-more-open",
      "say-what-bothers-you",
      "become-the-best-version-of-yourself",
    ],
    "resources.html": [
      "prevent-burnout",
      "handle-exam-stress",
      "organize-schedule",
      "recognize-struggles",
      "understand-feelings",
      "learn-from-mistakes",
    ],
  };

  for (const [page, sectionIds] of Object.entries(contents)) {
    const html = readFileSync(page, "utf8");
    for (const id of sectionIds) {
      assert.match(html, new RegExp(`id="${id}"`), `${page} should define ${id}`);
      assert.match(html, new RegExp(`href="#${id}"`), `${page} should link to ${id}`);
    }
  }
});
