import { expect, test } from "@playwright/test";

const interviews = [
  { heading: "How to prevent academic burnout?", slug: "how-to-prevent-academic-burnout" },
  { heading: "How to handle the stress before an exam?", slug: "how-to-handle-the-stress-before-an-exam" },
  { heading: "How to organize your schedule in the most beneficial way?", slug: "how-to-organize-your-schedule-in-the-most-beneficial-way" },
  { heading: "How to recognize signs that somebody might be struggling?", slug: "how-to-recognize-signs-that-somebody-might-be-struggling" },
  { heading: "How to understand your feelings better?", slug: "how-to-understand-your-feelings-better" },
  { heading: "How to learn from your mistakes and become better?", slug: "how-to-learn-from-your-mistakes-and-become-better" },
];

test("resources page shows six interview videos with default English subtitles", async ({ page }) => {
  await page.goto("/resources.html");

  const sections = page.locator("section.interview");
  await expect(sections).toHaveCount(6);

  for (let i = 0; i < interviews.length; i++) {
    const section = sections.nth(i);
    await expect(section.locator("h2")).toHaveText(interviews[i].heading);

    const video = section.locator("video");
    await expect(video).toHaveCount(1);
    await expect(video).toHaveAttribute("controls", "");
    await expect(video).toHaveAttribute("preload", "none");
    await expect(video.locator("source")).toHaveAttribute("src", new RegExp(`${interviews[i].slug}\\.mp4$`));

    const track = video.locator("track");
    await expect(track).toHaveCount(1);
    await expect(track).toHaveAttribute("kind", "subtitles");
    await expect(track).toHaveAttribute("srclang", "en");
    await expect(track).toHaveAttribute("default", "");
    await expect(track).toHaveAttribute("src", new RegExp(`${interviews[i].slug}\\.vtt$`));
  }
});

test("each transcript starts collapsed and opens on click", async ({ page }) => {
  await page.goto("/resources.html");

  const transcripts = page.locator("section.interview details.transcript");
  await expect(transcripts).toHaveCount(6);

  const first = transcripts.first();
  await expect(first).not.toHaveAttribute("open", "");
  await first.locator("summary").click();
  await expect(first).toHaveAttribute("open", "");
});

test("the test server serves subtitle and video resources", async ({ request }) => {
  const vtt = await request.get("/resources/how-to-prevent-academic-burnout.vtt");
  expect(vtt.status()).toBe(200);
  expect((await vtt.text()).trimStart()).toContain("WEBVTT");

  const mp4 = await request.get("/resources/how-to-recognize-signs-that-somebody-might-be-struggling.mp4");
  expect(mp4.status()).toBe(200);
  expect(mp4.headers()["content-type"]).toContain("video/mp4");
});
