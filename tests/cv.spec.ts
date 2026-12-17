import { readdir, readFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";

import { expect, test } from "@playwright/test";

import { cv } from "../src/content/cv";
import { downloadCv } from "../src/content/profile";

/*
 * The CV download, end to end: the file the build publishes, and the control
 * that saves it.
 *
 * `pnpm cv` writes its PDF, markdown draft and preview strip to the
 * git-ignored docs/cv/, and promoting a reviewed PDF to public/ is a manual
 * step. So the published file is not reproduced by any build, and these
 * assertions are the only thing standing between a content edit and a site
 * offering a stale or missing CV.
 *
 * The generator's own report covers what is inside the document — page count,
 * tagging, language, link annotations. What it cannot see is whether the file
 * reached the build under the name the markup asks for, which is this.
 */

const DIST = resolve(process.cwd(), "dist");
const PDF = `/${cv.meta.fileName}`;

async function walk(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name);
      return entry.isDirectory() ? walk(path) : [path];
    }),
  );
  return files.flat();
}

test("the published PDF is the only one in the build, under the content module's filename", async () => {
  const pdfs = (await walk(DIST))
    .map((file) => relative(DIST, file))
    .filter((file) => file.toLowerCase().endsWith(".pdf"));

  expect(pdfs, "drafts and reference documents must never reach the build").toEqual([
    cv.meta.fileName,
  ]);
});

test("the published PDF is a real, complete document", async () => {
  const bytes = await readFile(join(DIST, cv.meta.fileName));

  expect(bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");
  expect(bytes.subarray(-1024).toString("latin1")).toContain("%%EOF");

  /* The generator reports ~250 KB with the real faces embedded. An order of
     magnitude below that is a fontless or truncated render, not a CV. */
  expect(bytes.byteLength).toBeGreaterThan(50_000);
});

test("the PDF is served from this origin as a PDF", async ({ request }) => {
  const response = await request.get(PDF);

  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("application/pdf");
});

test("the masthead control saves the file rather than navigating to it", async ({ page }) => {
  await page.goto("/");

  const control = page.getByRole("link", { name: downloadCv.label });
  const download = await Promise.all([page.waitForEvent("download"), control.click()]).then(
    ([event]) => event,
  );

  expect(download.suggestedFilename()).toBe(cv.meta.fileName);
  /* The control saved the file; the page it was clicked from is still here. */
  expect(new URL(page.url()).pathname).toBe("/");
});

/*
 * `download` is ignored cross-origin, so the attribute on an external link
 * would be a silent no-op dressed as a feature. Only the CV carries it.
 */
test("no other link claims to be a download", async ({ page }) => {
  for (const route of ["/", "/accessibility", "/privacy", "/email-foundry", "/404"]) {
    await page.goto(route);

    const downloads = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLAnchorElement>("a[download]")].map((anchor) => ({
        href: anchor.getAttribute("href"),
        external: anchor.getAttribute("target") === "_blank",
      })),
    );

    for (const link of downloads) {
      expect(link.href, `${route} · a download must be served from this origin`).toBe(PDF);
      expect(link.external).toBe(false);
    }
  }
});

/*
 * The source document stays a development route. It is the same content as
 * the PDF, so publishing it would put an unstyled second CV at a guessable
 * URL — and the deliverable was decided to be the PDF alone.
 */
test("the CV page and its working files are absent from the build", async ({ request }) => {
  expect((await request.get("/dev/cv")).status()).toBe(404);

  const files = (await walk(DIST)).map((file) => relative(DIST, file));
  expect(files.filter((file) => /cv-draft|cv-preview|linkedin-profile/i.test(file))).toEqual([]);

  const html = await Promise.all(
    files.filter((file) => file.endsWith(".html")).map((file) => readFile(join(DIST, file), "utf8")),
  );
  for (const page of html) {
    expect(page, "the CV document's own markup must not be inlined anywhere").not.toContain("cv__");
  }
});
