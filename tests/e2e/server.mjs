// Zero-dependency static server for the Playwright browser suite.
//
// Serves exactly the website files the deploy workflow stages (the five HTML
// pages, styles.css, survey.js, and assets/) and nothing repository-only.
// Path traversal is rejected, and everything outside the whitelist 404s.

import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

// fileURLToPath keeps a trailing slash on directory URLs; drop it so the
// prefix check below compares like-for-like paths.
const repoRoot = fileURLToPath(new URL("../..", import.meta.url)).replace(/[/\\]$/, "");
const port = Number(process.env.PORT ?? 4173);

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".vtt": "text/vtt; charset=utf-8",
};

const rootFiles = new Set([
  "index.html",
  "wellbeing.html",
  "resources.html",
  "support.html",
  "survey.html",
  "styles.css",
  "survey.js",
]);

function resolveFile(urlPath) {
  if (urlPath === "/") return join(repoRoot, "index.html");

  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }

  const cleaned = normalize(decoded).replace(/^[/\\]+/, "");
  const absolute = join(repoRoot, cleaned);
  if (absolute !== repoRoot && !absolute.startsWith(repoRoot + sep)) {
    return null;
  }

  const rel = relative(repoRoot, absolute);
  if (
    rootFiles.has(rel) ||
    rel.startsWith("assets" + sep) ||
    rel.startsWith("resources" + sep)
  ) {
    return absolute;
  }
  return null;
}

const server = createServer((req, res) => {
  const urlPath = new URL(req.url, "http://127.0.0.1").pathname;

  if (urlPath === "/favicon.ico") {
    res.writeHead(204);
    res.end();
    return;
  }

  const file = resolveFile(urlPath);
  if (!file || !existsSync(file) || statSync(file).isDirectory()) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }

  const type = contentTypes[extname(file).toLowerCase()] ?? "application/octet-stream";
  res.writeHead(200, { "content-type": type, "cache-control": "no-store" });
  createReadStream(file).pipe(res);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Test site serving on http://127.0.0.1:${port}`);
});
