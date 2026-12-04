/*
 * A foreground static server for dist/, used only by Playwright.
 *
 * WHY NOT `astro preview`: that command daemonises — it forks a background
 * process and returns — so Playwright sees its webServer command exit
 * immediately and aborts with "Process from config.webServer exited early".
 * Its background mode also keeps a lock file, which means a crashed run leaves
 * an orphan holding the port. This stays in the foreground, dies with the
 * signal Playwright sends it, and has no lifecycle of its own to get wrong.
 *
 * It serves exactly what GitHub Pages would: the built files, with Astro's
 * `trailingSlash: "ignore"` behaviour, and nothing injected. The Content
 * Security Policy is delivered by a <meta> tag inside the HTML itself, so the
 * real policy is still exercised here.
 */
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";

const ROOT = resolve(process.argv[2] ?? "dist");
const PORT = Number(process.argv[3] ?? 4330);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".pdf": "application/pdf",
};

async function resolveFile(pathname) {
  /* normalize collapses any ../ before it can escape ROOT. */
  const relative = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, "");
  const candidate = join(ROOT, relative);
  if (!candidate.startsWith(ROOT)) return null;

  const attempts = [candidate, join(candidate, "index.html"), `${candidate}.html`];
  for (const attempt of attempts) {
    try {
      const info = await stat(attempt);
      if (info.isFile()) return attempt;
    } catch {
      /* try the next shape */
    }
  }
  return null;
}

const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? "/", `http://localhost:${PORT}`);
  const file = await resolveFile(pathname === "/" ? "/index.html" : pathname);

  if (!file) {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }

  response.writeHead(200, {
    "content-type": TYPES[extname(file).toLowerCase()] ?? "application/octet-stream",
    /* Fonts are fetched with crossorigin="anonymous" because of the preload. */
    "access-control-allow-origin": "*",
    "cache-control": "no-store",
  });
  createReadStream(file).pipe(response);
});

server.listen(PORT, () => {
  console.log(`serving ${ROOT} on http://localhost:${PORT}`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
