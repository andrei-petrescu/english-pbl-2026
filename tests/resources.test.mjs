import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "@playwright/test";

const interviews = [
  { id: "prevent-burnout", heading: "How to prevent academic burnout?", slug: "how-to-prevent-academic-burnout" },
  { id: "handle-exam-stress", heading: "How to handle the stress before an exam?", slug: "how-to-handle-the-stress-before-an-exam" },
  { id: "organize-schedule", heading: "How to organize your schedule in the most beneficial way?", slug: "how-to-organize-your-schedule-in-the-most-beneficial-way" },
  { id: "recognize-struggles", heading: "How to recognize signs that somebody might be struggling?", slug: "how-to-recognize-signs-that-somebody-might-be-struggling" },
  { id: "understand-feelings", heading: "How to understand your feelings better?", slug: "how-to-understand-your-feelings-better" },
  { id: "learn-from-mistakes", heading: "How to learn from your mistakes and become better?", slug: "how-to-learn-from-your-mistakes-and-become-better" },
];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

test("resources page has one 'Resources' h1 with an 'Interviews' label after it", () => {
  const html = readFileSync("resources.html", "utf8");

  assert.equal((html.match(/<h1\b/g) || []).length, 1, "exactly one h1");
  assert.match(html, /<h1[^>]*>\s*Resources\s*<\/h1>/, "the h1 reads 'Resources'");

  const h1Index = html.indexOf("<h1");
  const labelIndex = html.indexOf('class="edition-line"');
  assert.ok(h1Index !== -1, "resources.html should have a main heading");
  assert.ok(labelIndex !== -1, "resources.html should have a running label");
  assert.ok(labelIndex > h1Index, "the running label should follow the h1");
  assert.match(html, /class="edition-line"[^>]*>\s*Interviews\s*</, "the label reads 'Interviews'");
});

test("resources page lists six interview sections with video, subtitle track, and transcript", () => {
  const html = readFileSync("resources.html", "utf8");

  const sections = [...html.matchAll(/<section\s+class="interview"[^>]*>([\s\S]*?)<\/section>/g)].map((m) => m[1]);
  assert.equal(sections.length, 6, "six interview sections");

  interviews.forEach((interview, index) => {
    const section = sections[index];

    assert.match(section, new RegExp(`<h2[^>]*id="${interview.id}"[^>]*>`), `section ${index} should carry id ${interview.id}`);
    assert.match(section, new RegExp(`<h2[^>]*>\\s*${escapeRe(interview.heading)}\\s*</h2>`), `section ${index} should be headed '${interview.heading}'`);

    assert.match(section, /<video\b[\s\S]*?<\/video>/, `section ${index} should have a video`);
    assert.match(section, /<video\b[^>]*controls/, `section ${index} video should expose controls`);
    assert.match(section, /<video\b[^>]*preload="none"/, `section ${index} video should not preload`);
    assert.match(section, new RegExp(`src="resources/${interview.slug}\\.mp4"`), `section ${index} should source ${interview.slug}.mp4`);

    const track = section.match(/<track\b[^>]*>/);
    assert.ok(track, `section ${index} should have a subtitle track`);
    assert.match(track[0], /kind="subtitles"/, "the track should be subtitles");
    assert.match(track[0], /srclang="en"/, "the track should be English");
    assert.match(track[0], /\bdefault\b/, "the track should be on by default");
    assert.match(track[0], new RegExp(`src="resources/${interview.slug}\\.vtt"`), `section ${index} track should point to ${interview.slug}.vtt`);

    assert.match(section, /<details[^>]*class="transcript"/, `section ${index} should have a transcript box`);
    assert.match(section, /<summary[^>]*>\s*Read transcript\s*<\/summary>/, `section ${index} transcript should be labelled 'Read transcript'`);
    assert.doesNotMatch(section, /<details[^>]*\bopen\b/, `section ${index} transcript should start collapsed`);
  });
});


test("resources page keeps the full primary navigation", () => {
  const html = readFileSync("resources.html", "utf8");
  const navigation = html.match(
    /<nav\b[^>]*aria-label=["']Primary navigation["'][^>]*>([\s\S]*?)<\/nav>/i,
  );
  assert.ok(navigation, "resources.html should have primary navigation");
  const navContent = navigation[1].replace(/<!--[\s\S]*?-->/g, "");
  const links = [...navContent.matchAll(/<a\b([^>]*)>/gi)].map(
    ([, attrs]) => attrs.match(/\bhref=["']([^"']+)["']/i)?.[1],
  );
  assert.deepEqual(
    [...links].sort(),
    ["index.html", "resources.html", "support.html", "survey.html", "wellbeing.html"].sort(),
    "resources.html should link to all five guide pages",
  );
});
