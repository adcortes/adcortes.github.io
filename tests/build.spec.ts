import { readdir, readFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";

import { expect, test } from "@playwright/test";

import { appearanceDefaults } from "../src/content/site";

/*
 * What the build does and does not contain.
 *
 * The development specimen is the reason this file exists. It lives in
 * src/dev/, outside Astro's router, and astro.config.mjs injects its route only
 * when the command is `dev`. That is two independent guards, and it is still
 * worth asserting: a specimen page shipped to production would publish a
 * half-finished design system at a guessable URL, and nothing else in the suite
 * would notice.
 *
 * The rest asserts the foundations actually reached the output — the four
 * palette combinations in particular, because the contrast spec and the
 * appearance controls both depend on all four shipping even though only one is
 * reachable today.
 */

const DIST = resolve(process.cwd(), "dist");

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

test("the development specimen is absent from the production build", async () => {
  const files = (await walk(DIST)).map((file) => relative(DIST, file));

  expect(
    files.filter((file) => /specimen|\bdev\b/i.test(file)),
    `built files: ${files.join(", ")}`,
  ).toEqual([]);

  /* Belt and braces: none of the specimen's own markup may appear in any
     emitted HTML, however the route was reached. */
  const html = await Promise.all(
    files.filter((file) => file.endsWith(".html")).map((file) => readFile(join(DIST, file), "utf8")),
  );
  for (const page of html) {
    expect(page).not.toContain("data-role=");
    expect(page).not.toContain("Design tokens");
    expect(page).not.toContain("sp__");
  }
});

test("the specimen route is not served", async ({ request }) => {
  expect((await request.get("/dev/specimen")).status()).toBe(404);
});

test("all four palette combinations ship", async ({ page }) => {
  await page.goto("/");

  /* Read from the stylesheets the page actually loaded, rather than grepping
     the HTML, so this holds whether or not the CSS stays inlined. */
  const selectors = await page.evaluate(() =>
    [...document.styleSheets]
      .flatMap((sheet) => {
        try {
          return [...sheet.cssRules];
        } catch {
          return [];
        }
      })
      .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule)
      .map((rule) => rule.selectorText),
  );

  for (const palette of ["earth", "warm"]) {
    for (const mode of ["light", "dark"]) {
      expect(
        selectors,
        `the ${palette} ${mode} combination must be in the build — the contrast tests and the appearance controls both need it`,
      ).toContain(`[data-palette="${palette}"][data-mode="${mode}"]`);
    }
  }

  for (const surface of ["profile", "experience", "contact", "footer"]) {
    expect(selectors).toContain(`[data-surface="${surface}"]`);
  }
});

test("the root element resolves to the configured appearance with nothing stored", async ({
  page,
  request,
}) => {
  await page.goto("/");

  const root = await page.evaluate(() => ({
    palette: document.documentElement.dataset.palette,
    mode: document.documentElement.dataset.mode,
    /* An external script in the head would mean a second copy of the logic, or
       a request standing before first paint. All three head scripts are
       injected inline: appearance, menu and scroll. The analytics beacon is
       external, which is exactly why it sits in the body instead. */
    externalInHead: document.head.querySelectorAll("script[src]").length,
    inline: document.querySelectorAll("script:not([src])").length,
  }));

  expect(root.palette).toBe(appearanceDefaults.palette);
  expect(root.mode).toBe(appearanceDefaults.mode);
  expect(root.externalInHead).toBe(0);
  expect(root.inline).toBe(3);
  expect((await request.get("/scripts/appearance.js")).status()).toBe(404);
});

test("every font file is published", async () => {
  const files = (await walk(join(DIST, "fonts"))).map((file) => relative(join(DIST, "fonts"), file));
  expect(files.filter((file) => file.endsWith(".woff2")).sort()).toEqual([
    "dm-mono-400-latin-ext.woff2",
    "dm-mono-400-latin.woff2",
    "dm-mono-500-latin-ext.woff2",
    "dm-mono-500-latin.woff2",
    "manrope-latin-ext.woff2",
    "manrope-latin.woff2",
    "playfair-display-italic-latin-ext.woff2",
    "playfair-display-italic-latin.woff2",
    "playfair-display-latin-ext.woff2",
    "playfair-display-latin.woff2",
  ]);
});
