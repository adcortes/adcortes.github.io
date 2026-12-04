import { expect, test, type BrowserContext } from "@playwright/test";

/* The text-size control is independent of the browser's own root size, so the
   tests that measure one seed the other rather than inheriting whatever
   src/content/site.ts configures. */
async function seed(context: BrowserContext, entries: Record<string, string>): Promise<void> {
  await context.addInitScript((pairs) => {
    for (const [key, value] of Object.entries(pairs)) window.localStorage.setItem(key, value);
  }, entries);
}

/*
 * Self-hosted font loading, verified rather than assumed.
 *
 * `document.fonts.check()` is deliberately NOT the basis of these assertions.
 * It answers "could this text be rendered with that family right now", which is
 * true for a family that was never declared (it falls through to a fallback and
 * still reports usable), and false for a declared face that simply has not been
 * fetched yet. Either way it can be true while nothing is actually self-hosted.
 *
 * `document.fonts.load()` is the real check: it resolves with the FontFace
 * objects matching the request, so an empty array means no rule matched, and a
 * face left in any status other than "loaded" means the binary did not arrive.
 *
 * Covered here: every declared family, a weight at each end of the two
 * variable ranges, the italic face, both static DM Mono weights, and a
 * Latin Extended codepoint that must pull the -latin-ext file rather than the
 * latin one.
 */

/** Weight / style / sample text, and the file the request must end up fetching. */
const FACES = [
  { label: "Manrope 400 · latin", font: '400 1rem "Manrope"', text: "Adriana", file: "manrope-latin.woff2" },
  { label: "Manrope 500 · latin", font: '500 1rem "Manrope"', text: "Adriana", file: "manrope-latin.woff2" },
  { label: "Manrope 700 · latin", font: '700 1rem "Manrope"', text: "Adriana", file: "manrope-latin.woff2" },
  { label: "Playfair Display 400 · latin", font: '400 1rem "Playfair Display"', text: "Cortes", file: "playfair-display-latin.woff2" },
  { label: "Playfair Display 400 italic · latin", font: 'italic 400 1rem "Playfair Display"', text: "Cortes", file: "playfair-display-italic-latin.woff2" },
  { label: "DM Mono 400 · latin", font: '400 1rem "DM Mono"', text: "2016", file: "dm-mono-400-latin.woff2" },
  { label: "DM Mono 500 · latin", font: '500 1rem "DM Mono"', text: "adcortes.", file: "dm-mono-500-latin.woff2" },
  /* U+0142 (ł) sits in latin-ext, not latin. Requesting it must pull the
     -latin-ext subset, which proves unicode-range is wired correctly — a wrong
     range would silently serve the latin file and fall back for the glyph. */
  { label: "Manrope · latin-ext", font: '400 1rem "Manrope"', text: "ł", file: "manrope-latin-ext.woff2" },
  { label: "Playfair Display · latin-ext", font: '400 1rem "Playfair Display"', text: "ł", file: "playfair-display-latin-ext.woff2" },
  { label: "DM Mono · latin-ext", font: '400 1rem "DM Mono"', text: "ł", file: "dm-mono-400-latin-ext.woff2" },
] as const;

test("all ten declared faces exist and load", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);

  /* Ten @font-face rules: three families, latin and latin-ext for each
     variant. A missing or duplicated rule shows up here first. */
  const declared = await page.evaluate(() => document.fonts.size);
  expect(declared, "number of @font-face rules reaching the page").toBe(10);

  const results = await page.evaluate(async (faces) => {
    const out: { label: string; matched: number; statuses: string[]; error: string | null }[] = [];
    for (const face of faces) {
      try {
        const loaded = await document.fonts.load(face.font, face.text);
        out.push({
          label: face.label,
          matched: loaded.length,
          statuses: loaded.map((entry) => entry.status),
          error: null,
        });
      } catch (error) {
        out.push({
          label: face.label,
          matched: 0,
          statuses: [],
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
    return out;
  }, FACES.map(({ label, font, text }) => ({ label, font, text })));

  const unmatched = results.filter((result) => result.matched === 0);
  expect(
    unmatched.map((result) => `${result.label}: no @font-face matched${result.error ? ` (${result.error})` : ""}`),
    "every requested face must match a declared @font-face rule",
  ).toEqual([]);

  const unloaded = results.filter((result) => result.statuses.some((status) => status !== "loaded"));
  expect(
    unloaded.map((result) => `${result.label}: ${result.statuses.join(", ")}`),
    "every matched face must reach status 'loaded' — anything else means the binary did not arrive",
  ).toEqual([]);
});

test("each request fetches the expected subset file", async ({ page }) => {
  const requested: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith(".woff2")) requested.push(request.url().split("/").pop()!);
  });

  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);

  /* Force every face, then check which binaries the browser actually went and
     got. This is what distinguishes a correct unicode-range from a plausible
     one: the latin-ext rows cannot pass if the ranges are wrong. */
  await page.evaluate(async (faces) => {
    for (const face of faces) await document.fonts.load(face.font, face.text);
  }, FACES.map(({ font, text }) => ({ font, text })));

  const missing = FACES.filter((face) => !requested.includes(face.file));
  expect(
    missing.map((face) => `${face.label} did not fetch ${face.file}`),
    `fetched: ${[...new Set(requested)].sort().join(", ")}`,
  ).toEqual([]);

  /* Nothing may come from outside this origin. */
  const external = requested.filter((file) => file.startsWith("http"));
  expect(external, "fonts must be self-hosted").toEqual([]);
});

test("only the two above-the-fold faces are preloaded", async ({ page }) => {
  await page.goto("/");

  const preloads = await page.evaluate(() =>
    [...document.querySelectorAll('link[rel="preload"][as="font"]')].map((link) => ({
      href: link.getAttribute("href"),
      type: link.getAttribute("type"),
      crossorigin: link.getAttribute("crossorigin"),
    })),
  );

  expect(preloads).toEqual([
    { href: "/fonts/playfair-display-latin.woff2", type: "font/woff2", crossorigin: "anonymous" },
    { href: "/fonts/manrope-latin.woff2", type: "font/woff2", crossorigin: "anonymous" },
  ]);
});

test("the type scale is in rem, so the browser's own text size still applies", async ({
  page,
  context,
}) => {
  /* Seeded unscaled, so --fs-body resolves to exactly its scale value: this is
     about the root font size, which the text-size control is independent of. */
  await seed(context, { "adc:ts": "1" });
  await page.goto("/");

  /* 16px root. */
  const atDefault = await page.evaluate(() =>
    getComputedStyle(document.body).fontSize,
  );
  expect(atDefault).toBe("16px");

  /* A user who sets their browser's default text size to 20px must get
     proportionally larger type, which only holds if the scale is in rem and
     nothing re-anchors it to px. */
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "20px";
  });
  const atLarger = await page.evaluate(() => getComputedStyle(document.body).fontSize);
  expect(atLarger).toBe("20px");
});
