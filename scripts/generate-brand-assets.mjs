/*
 * Regenerates the three brand binaries in public/ from the design tokens:
 * the favicons and the Open Graph card.
 *
 * They are derived art, not hand-drawn assets — the wordmark set in the real
 * DM Mono and Playfair Display binaries from public/fonts/, on the earth palette's
 * paper and ink. Chromium (already present for Playwright) does the
 * typesetting, so no font-parsing or image dependency is added. Run it when a
 * token or the wordmark changes:
 *
 *   node scripts/generate-brand-assets.mjs
 *
 * public/fonts/ is served over HTTP during the run because Chromium refuses
 * file:// font fetches.
 */
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { writeFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";

import { chromium } from "@playwright/test";

const PUBLIC = resolve("public");
const PORT = 4331;

/* The earth palette in light mode — src/styles/primitives.css. */
const INK = "#2f2c3f"; /* --earth-violet-20 */
const PAPER = "#f4f4ef"; /* --earth-stone-96 */
const LIME = "#9dbb2f"; /* --earth-lime-71 */
const OLIVE = "#4a631e"; /* --earth-olive-39, the masthead accent */
const MUTED = "#605b7a"; /* --earth-violet-39 */

const FACES = `
  @font-face {
    font-family: "DM Mono";
    font-weight: 500;
    src: url("http://localhost:${PORT}/fonts/dm-mono-500-latin.woff2") format("woff2");
  }
  @font-face {
    font-family: "Playfair Display";
    font-style: normal;
    font-weight: 400;
    src: url("http://localhost:${PORT}/fonts/playfair-display-latin.woff2") format("woff2");
  }
  @font-face {
    font-family: "Playfair Display";
    font-style: italic;
    font-weight: 400;
    src: url("http://localhost:${PORT}/fonts/playfair-display-italic-latin.woff2") format("woff2");
  }
`;

/*
 * The favicon mark: "ad" with the wordmark's one coloured glyph, on ink.
 * Inverted against the page on purpose — a paper square dissolves into light
 * browser chrome, where a tab icon has to hold its own edge.
 */
const favicon = (size) => `
  <style>
    ${FACES}
    html, body { margin: 0; }
    body {
      width: ${size}px; height: ${size}px;
      display: flex; align-items: center; justify-content: center;
      background: ${INK};
      font-family: "DM Mono", monospace;
      font-weight: 500;
      font-size: ${size * 0.44}px;
      line-height: 1;
      white-space: nowrap;
      color: ${PAPER};
      letter-spacing: -0.06em;
    }
    i { font-style: normal; color: ${LIME}; }
  </style>
  <body><span>ad<i>.</i></span></body>
`;

/*
 * The social card: the masthead's own treatment at card scale — the wordmark,
 * the name in Playfair with the italic accent on the surname, the role in DM
 * Mono. No element that is not already on the page.
 */
const card = `
  <style>
    ${FACES}
    html, body { margin: 0; }
    body {
      width: 1200px; height: 630px;
      box-sizing: border-box;
      padding: 96px 104px;
      display: flex; flex-direction: column; justify-content: space-between;
      background: ${PAPER};
      color: ${INK};
    }
    .wordmark {
      font-family: "DM Mono", monospace;
      font-weight: 500;
      font-size: 40px;
      letter-spacing: -0.02em;
    }
    .wordmark i { font-style: normal; color: ${LIME}; }
    h1 {
      margin: 0;
      font-family: "Playfair Display", serif;
      font-weight: 400;
      font-size: 132px;
      line-height: 0.98;
      letter-spacing: -0.035em;
    }
    h1 em {
      font-style: italic;
      color: ${OLIVE};
      letter-spacing: -0.02em;
    }
    p {
      margin: 36px 0 0;
      font-family: "DM Mono", monospace;
      font-weight: 500;
      font-size: 34px;
      color: ${MUTED};
    }
  </style>
  <body>
    <div class="wordmark">adcortes<i>.</i></div>
    <div>
      <h1>Adriana <em>Cortes</em></h1>
      <p>UX Engineer &middot; UI Developer</p>
    </div>
  </body>
`;

const TYPES = { ".woff2": "font/woff2" };

const server = createServer((request, response) => {
  const file = join(PUBLIC, new URL(request.url, "http://x").pathname);
  if (!file.startsWith(PUBLIC)) return response.writeHead(403).end();
  response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).on("error", () => response.writeHead(404).end()).pipe(response);
});

/*
 * A Vista-era .ico: the directory entries point at whole PNG files rather than
 * at BMP bitmaps, which every browser and Windows itself accepts. Only the
 * implicit /favicon.ico probe still needs this file at all — the <link> tags
 * name the PNGs directly.
 */
const ico = (images) => {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  let offset = header.length;
  images.forEach(({ size, png }, index) => {
    const entry = 6 + index * 16;
    header.writeUInt8(size >= 256 ? 0 : size, entry);
    header.writeUInt8(size >= 256 ? 0 : size, entry + 1);
    header.writeUInt32LE(32, entry + 4);
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });

  return Buffer.concat([header, ...images.map(({ png }) => png)]);
};

await new Promise((done) => server.listen(PORT, done));
const browser = await chromium.launch();

const shoot = async (html, width, height) => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.setContent(html, { baseURL: `http://localhost:${PORT}/` });
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ type: "png" });
  await page.close();
  return png;
};

const sizes = [16, 32, 48];
const pngs = [];
for (const size of sizes) pngs.push({ size, png: await shoot(favicon(size), size, size) });

await writeFile("public/favicon.ico", ico(pngs));
await writeFile("public/favicon-32.png", pngs.find(({ size }) => size === 32).png);
await writeFile("public/apple-touch-icon.png", await shoot(favicon(180), 180, 180));
await writeFile("public/og-card.png", await shoot(card, 1200, 630));

await browser.close();
server.close();

console.log("wrote public/favicon.ico, favicon-32.png, apple-touch-icon.png, og-card.png");
