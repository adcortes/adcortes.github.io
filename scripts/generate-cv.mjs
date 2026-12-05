/*
 * Renders the CV to PDF with the Chromium Playwright already installs.
 *
 * It prints /dev/cv from a dev server rather than anything in dist/, because
 * that route is deliberately absent from a build. The dev server also serves
 * public/fonts/ at the root-absolute paths the @font-face rules use, so the
 * real faces load — hence the wait on document.fonts.ready before printing.
 *
 * OUT_DIR is git-ignored, so nothing here is published until it is moved.
 */
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import { dev } from "astro";
import { chromium } from "@playwright/test";

import { cv } from "../src/content/cv.ts";

const PORT = 4331;
const ROUTE = `http://127.0.0.1:${PORT}/dev/cv`;
const OUT_DIR = resolve("docs/cv");
const PDF = join(OUT_DIR, cv.meta.fileName);
const MARKDOWN = join(OUT_DIR, "cv-draft.md");
const PREVIEW = join(OUT_DIR, "cv-preview.png");

/*
 * A4 less the @page margins in cv.css, at 96dpi. Rendering the preview at
 * exactly this size means the strip breaks where the PDF breaks.
 */
const CONTENT_PX = { width: 658, height: 1009 };

/*
 * In process, not `spawn("astro dev")`: the CLI re-spawns the server into a
 * process group of its own, which neither a child signal nor a group kill
 * reaches, so every run leaked a server holding the port.
 */
async function startDevServer() {
  return dev({
    root: resolve("."),
    server: { port: PORT, host: "127.0.0.1" },
    logLevel: "error",
  });
}

function toMarkdown() {
  const out = [];
  const { header, labels } = cv;

  out.push(`# ${header.name.lead}${header.name.accent}`);
  out.push("");
  out.push(`**${header.title}**  `);
  out.push(`${header.qualifier}  `);
  out.push(
    [header.location, ...header.links.map((link) => link.label)].join(" · "),
  );
  out.push("");
  out.push(
    "> Generated from `src/content/cv.ts` by `pnpm cv`. Edit the content file, not this one.",
  );
  out.push("");

  out.push(`## ${labels.summary}`, "");
  for (const paragraph of cv.summary) out.push(paragraph, "");

  out.push(`## ${labels.competencies}`, "");
  for (const competency of cv.competencies) {
    out.push(`- **${competency.label}:** ${competency.items.join(", ")}`);
  }
  out.push("");

  out.push(`## ${labels.experience}`, "");
  for (const role of cv.experience) {
    const arrangement = role.arrangement ? ` *(${role.arrangement})*` : "";
    const location = role.location ? ` · ${role.location}` : "";
    out.push(`### ${role.organisation}${arrangement} — ${role.period}`);
    out.push(`*${role.title}*${location}`, "");
    if (role.intro) out.push(role.intro, "");
    for (const bullet of role.bullets ?? []) out.push(`- ${bullet}`);
    for (const bullet of role.ledBullets ?? []) {
      out.push(`- **${bullet.lead}** — ${bullet.text}`);
    }
    out.push("");
  }

  out.push(`## ${labels.education}`, "");
  for (const entry of cv.education) {
    out.push(`**${entry.qualification}** · ${entry.institution} · ${entry.period}`);
  }
  out.push("");

  out.push(`## ${labels.languages}`, "");
  out.push(cv.languages.join(" · "), "");

  return out.join("\n");
}

/* Byte-level checks, so the run needs no PDF parser to report what it made. */
async function inspect(path) {
  const bytes = await readFile(path);
  const text = bytes.toString("latin1");
  const pagesNode = /\/Type\s*\/Pages[\s\S]{0,400}?\/Count\s+(\d+)/.exec(text);

  return {
    bytes: (await stat(path)).size,
    pages: pagesNode ? Number(pagesNode[1]) : null,
    tagged: text.includes("/StructTreeRoot"),
    lang: /\/Lang\s*\(([^)]*)\)/.exec(text)?.[1] ?? null,
    outline: text.includes("/Outlines"),
    uriAnnotations: (text.match(/\/S\s*\/URI/g) ?? []).length,
  };
}

const server = await startDevServer();
let browser;

try {
  await mkdir(OUT_DIR, { recursive: true });

  browser = await chromium.launch();
  const page = await browser.newPage();

  const problems = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text()}`);
  });
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));

  /*
   * networkidle, not load: Vite reloads once after first compiling the route,
   * which destroys the execution context under any evaluate running too early.
   */
  await page.goto(ROUTE, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  const sourceLinks = await page.evaluate(() =>
    [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")),
  );
  const headings = await page.evaluate(() =>
    [...document.querySelectorAll("h1, h2, h3")].map((h) => `${h.tagName} ${h.textContent.trim()}`),
  );

  await page.pdf({
    path: PDF,
    format: "A4",
    /* @page in cv.css owns the size and margins. */
    preferCSSPageSize: true,
    printBackground: true,
    /* Chromium's own header/footer is separate text a parser sees out of order. */
    displayHeaderFooter: false,
    tagged: true,
    /* An outline needs tagging on; the flag alone writes no /Outlines. */
    outline: true,
  });

  /* One strip at print width: a bad break is visible without rasterising. */
  await page.setViewportSize(CONTENT_PX);
  await page.emulateMedia({ media: "print" });
  await page.screenshot({ path: PREVIEW, fullPage: true });

  const contentHeight = await page.evaluate(
    () => document.querySelector(".cv").getBoundingClientRect().height,
  );

  await writeFile(MARKDOWN, toMarkdown(), "utf8");

  const report = await inspect(PDF);

  console.log(`\nPDF       ${PDF}`);
  console.log(`Markdown  ${MARKDOWN}`);
  console.log(`Preview   ${PREVIEW}`);
  console.log(`\nSize      ${(report.bytes / 1024).toFixed(0)} KB  (Greenhouse parses below 2560 KB)`);
  console.log(`Pages     ${report.pages ?? "unknown"}`);
  console.log(`Tagged    ${report.tagged ? "yes (/StructTreeRoot present)" : "NO"}`);
  console.log(`Outline   ${report.outline ? "yes" : "no"}`);
  console.log(`Language  ${report.lang ?? "NOT SET"}`);
  console.log(`Links     ${report.uriAnnotations} URI annotations · ${sourceLinks.length} in the source`);
  console.log(`Headings  ${headings.length}`);
  console.log(`Content   ${(contentHeight / CONTENT_PX.height).toFixed(2)} pages of flow`);

  if (report.pages !== 2) {
    console.log(`\nNote: ${report.pages} pages, not the two-page editorial target. Review the layout.`);
  }
  if (report.uriAnnotations !== sourceLinks.length) {
    console.log(`\nNote: link annotation count differs from the source. Check: ${sourceLinks.join(", ")}`);
  }
  if (problems.length > 0) {
    console.log(`\nPage problems:\n  ${problems.join("\n  ")}`);
  }
  console.log("");
} finally {
  await browser?.close();
  await server.stop();
}
