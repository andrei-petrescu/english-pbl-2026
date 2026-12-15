# Interview Videos on Resources Page — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put the six interview videos on `resources.html`, each under its matching topic heading, with English subtitles on by default and a collapsed "Read transcript" box, and deploy them.

**Architecture:** Static site (no build step). One `<h1>Resources</h1>` + a contents rail + six `<h2>` sections; each section holds a `<video>` with a `default` `<track>` (WebVTT) and a `<details class="transcript">`. Media lives in `resources/` (already there), which the Pages workflow and the test server both learn to serve.

**Tech Stack:** HTML5 `<video>`/`<track>`, WebVTT, plain CSS, ffmpeg (one-off re-encode), Playwright tests.

**Spec:** `docs/superpowers/specs/2026-12-16-interview-videos-design.md` (design agreed inline in conversation; summary below).

## Global Constraints

- Static site only: no framework, no build step, no JS required for subtitles or transcript (native `<track>` + `<details>`).
- Privacy (AGENTS.md #1): public repo; interview content is already the user's call — do not add names/contact/free-text.
- Design (AGENTS.md #7 / DESIGN.md): paper-first palette, square corners, no shadows/gradients, serif headings, thin 1px rules, visible focus, page label *below* h1, one h1 per page.
- Deployment (AGENTS.md #4): anything served must be registered in `deploy-pages.yml`'s `cp` step; `tests/deployment.test.mjs` checks exact `cp` lines.
- TDD: write/update the failing test first, confirm it fails, implement, re-run.
- Never commit on `main`: work is on the current feature branch.
- Source-attributed support info (AGENTS.md #6): the `source-note` disclaimer stays.

## Section → file mapping (fixed, confirmed from each video's opening question)

| id | h2 heading | slug (mp4 + vtt) |
|---|---|---|
| `prevent-burnout` | How to prevent academic burnout? | `how-to-prevent-academic-burnout` |
| `handle-exam-stress` | How to handle the stress before an exam? | `how-to-handle-the-stress-before-an-exam` |
| `organize-schedule` | How to organize your schedule in the most beneficial way? | `how-to-organize-your-schedule-in-the-most-beneficial-way` |
| `recognize-struggles` | How to recognize signs that somebody might be struggling? | `how-to-recognize-signs-that-somebody-might-be-struggling` |
| `understand-feelings` | How to understand your feelings better? | `how-to-understand-your-feelings-better` |
| `learn-from-mistakes` | How to learn from your mistakes and become better? | `how-to-learn-from-your-mistakes-and-become-better` |

New CSS/structural classes: `.interview`, `.interview-media`, `.transcript` (registered in DESIGN.md).

## Review Focus

- **Six videos must not all download on page load** — `preload="none"` on every `<video>`; a reasonable user on a phone shouldn't have ~100MB of video fetched immediately.
- **Subtitles on by default** — each `<track>` carries `default` and `srclang="en"`; a first-time viewer sees English captions without touching controls.
- **Video must not cause horizontal overflow** — `.interview-media video { width:100%; height:auto; }`; the existing 375px/1280px overflow e2e test must stay green.
- **Transcript must be keyboard-accessible and start collapsed** — `<details>` (not `<summary open>`); keyboard users can toggle it.
- **Deployment and the e2e server must serve `resources/`** — otherwise the videos 404 on the live site and in tests; pinned by `deployment.test.mjs` and the e2e suite.

---

## Task 1: Re-encode videos to 720p

**Files:** modify `resources/*.mp4` (in place, from `/tmp` scratch); backup originals to `~/.cache/whisper/video-backup/`.

- [ ] **Step 1:** Back up originals, then re-encode each to 720p H.264 (crf 28, `preset slow`, AAC 96k, `+faststart`), scale `-2:720` (cap height at 720, preserve aspect), into `/tmp/reencode/`.
- [ ] **Step 2:** Verify with `ffprobe` that each output is ≤720p, H.264, has an audio stream, and is meaningfully smaller; compare total before/after.
- [ ] **Step 3:** Replace `resources/*.mp4` with the re-encoded files.

## Task 2: Generate `.vtt` subtitles and transcript text

**Files:** create `resources/*.vtt`; produce transcript HTML for Task 4 (not committed as separate files).

- [ ] **Step 1:** One-off script reads each `resources/*.srt`, writes `resources/*.vtt` with a `WEBVTT` header, `.` millisecond separators, and leading whitespace stripped.
- [ ] **Step 2:** Same pass extracts the English text, joining cues into paragraphs split at inter-cue gaps > 1.5s, for embedding as `<p>` in each transcript.
- [ ] **Step 3:** Verify each `.vtt` parses (header present, cues well-formed) and each transcript is non-empty.

## Task 3: Update tests to describe the new page (red)

**Files:** modify `tests/site.test.mjs`, `tests/deployment.test.mjs`, create `tests/resources.test.mjs`, modify `tests/e2e/server.mjs` (so the new e2e spec can even resolve videos).

- [ ] **Step 1:** In `tests/site.test.mjs`, replace resources.html's contents map with the six ids from the table above.
- [ ] **Step 2:** Create `tests/resources.test.mjs` asserting (from file bytes): exactly one `<h1>` whose text is "Resources"; a `.edition-line` after it; six `<h2 id>` sections in the table's order; per section a `<video>` with a `<source>` ending in the slug `.mp4` and a `<track kind="subtitles" ... default srclang="en">` ending in the slug `.vtt`; a `<details class="transcript">` with a `<summary>`.
- [ ] **Step 3:** In `tests/deployment.test.mjs`, add `assert.match(workflow, /cp\s+-R\s+resources\s+_site\/resources/)`.
- [ ] **Step 4:** Create `tests/e2e/resources.spec.js`: resources.html shows six videos each with a default subtitle track; each video's transcript `<details>` is collapsed and toggles open on click.
- [ ] **Step 5:** In `tests/e2e/server.mjs`, add `.mp4`→`video/mp4` and `.vtt`→`text/vtt` content types and allow `rel.startsWith("resources" + sep)`.
- [ ] **Step 6:** Run the new/updated tests; confirm they FAIL against the current page (expected: one-h1/e2e resources assertions fail because the page still has six h1s and no video/track; deployment cp-line assertion fails).

## Task 4: Restructure `resources.html`

**Files:** modify `resources.html`.

- [ ] **Step 1:** Rewrite the reading column: single `<h1>Resources</h1>`, `<p class="edition-line">Interviews</p>`, a `.contents-rail` listing the six questions, and keep the `source-note`.
- [ ] **Step 2:** For each of the six sections, emit `<section class="interview">` with `<h2 id="...">`, a `<figure class="interview-media">` holding `<video controls preload="none">` + `<source type="video/mp4">` + `<track kind="subtitles" srclang="en" label="English" default>`, then `<details class="transcript"><summary>Read transcript</summary>` with the generated transcript paragraphs.
- [ ] **Step 3:** Run `tests/resources.test.mjs` + `tests/site.test.mjs` contents test; confirm the new-page assertions pass (nav/label tests on other pages may still be red — pre-existing).

## Task 5: Style the interview sections

**Files:** modify `styles.css`.

- [ ] **Step 1:** Add styles: `.interview` section spacing + bottom rule; `.interview-media video { width:100%; height:auto; display:block; background: var(--ink); }`; `.transcript` (square, 1px `--line` border-top, `summary` as a terracotta label with visible focus, comfortable paragraph spacing).
- [ ] **Step 2:** Keep it on-palette (no shadows/rounded) and ensure no horizontal overflow at 375px (covered by existing e2e).

## Task 6: Wire deployment

**Files:** modify `.github/workflows/deploy-pages.yml`.

- [ ] **Step 1:** Add `cp -R resources _site/resources` after the `assets` copy line.
- [ ] **Step 2:** Delete `resources/.DS_Store`.
- [ ] **Step 3:** Run `tests/deployment.test.mjs`; confirm the new `cp` assertion passes.

## Task 7: Update DESIGN.md

**Files:** modify `DESIGN.md`.

- [ ] **Step 1:** Add `.interview`, `.interview-media`, `.transcript` to the "Repeated structural classes" list, with a one-line note each.

## Task 8: Full verification

- [ ] **Step 1:** Run `npm test` (full Playwright suite: Chromium, Firefox, WebKit).
- [ ] **Step 2:** Confirm all resources-page assertions (static + e2e + deployment) are green.
- [ ] **Step 3:** Report the remaining red items that pre-existed this change (primary nav reduced to two links across pages, and the "links to every destination" / "navigation lists every page" tests), and confirm they failed before my work as well.
