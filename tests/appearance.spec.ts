import { readdir } from "node:fs/promises";
import { resolve } from "node:path";

import { expect, test, type BrowserContext, type Page } from "@playwright/test";

import { format, resolveTokens } from "./support/contrast";

/*
 * Preferences are seeded through the test context, because no production API
 * writes them yet. Ordering against the CSP meta and the generated hash belong
 * to tests/csp.spec.ts.
 */

const DIST = resolve(process.cwd(), "dist");

/** The appearance script as emitted: attributes in [1], its source text in [2]. */
const SCRIPT = /<script([^>]*)>([\s\S]*?adc:palette[\s\S]*?)<\/script>/;

const DEFAULTS = { palette: "earth", mode: "light", ts: "1" } as const;

type Sample = {
  hasBody: boolean;
  palette: string | undefined;
  mode: string | undefined;
  ts: string;
};

declare global {
  interface Window {
    __appearanceSamples?: Sample[];
  }
}

async function seed(context: BrowserContext, entries: Record<string, string>): Promise<void> {
  await context.addInitScript((pairs) => {
    for (const [key, value] of Object.entries(pairs)) window.localStorage.setItem(key, value);
  }, entries);
}

async function applied(page: Page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const computed = getComputedStyle(root);
    return {
      palette: root.dataset.palette,
      mode: root.dataset.mode,
      ts: computed.getPropertyValue("--ts").trim(),
      colorScheme: computed.getPropertyValue("color-scheme").trim(),
      /* --fs-body-base is 1rem, so this is the multiplier in pixels. */
      bodyFontSize: getComputedStyle(document.body).fontSize,
    };
  });
}

async function storage(page: Page) {
  return page.evaluate(() => {
    const entries: Record<string, string | null> = {};
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index)!;
      entries[key] = window.localStorage.getItem(key);
    }
    return { entries, length: window.localStorage.length };
  });
}

test("the appearance script is an attribute-free inline script in the head", async ({
  request,
}) => {
  const html = await (await request.get("/")).text();

  const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].filter((match) =>
    match[2]?.includes("adc:palette"),
  );
  expect(scripts, "exactly one script restores the appearance").toHaveLength(1);

  const [match] = scripts;
  /* A `src`, `defer`, `async` or `type="module"` would each let a frame paint
     before the script runs, silently. */
  expect(match![1]!.trim(), "the emitted tag must carry no attributes").toBe("");

  expect(match!.index, "it must be inside the head").toBeLessThan(html.indexOf("</head>"));
});

test("the appearance logic is not published as a fetchable asset", async ({ request }) => {
  expect((await request.get("/scripts/appearance.js")).status()).toBe(404);
  expect(await readdir(DIST)).not.toContain("scripts");
});

test("initialization never writes to storage", async ({ request }) => {
  const html = await (await request.get("/")).text();
  const source = SCRIPT.exec(html)![2]!;

  expect(source).not.toContain("setItem");
  expect(source).not.toContain("removeItem");
  expect(source).not.toContain("localStorage.clear");
});

test("with nothing stored the page is Earth Light at 100%", async ({ page }) => {
  await page.goto("/");

  expect(await applied(page)).toMatchObject({
    ...DEFAULTS,
    colorScheme: "light",
    bodyFontSize: "16px",
  });
});

for (const colorScheme of ["dark", "light"] as const) {
  test.describe(`with the OS colour preference set to ${colorScheme}`, () => {
    test.use({ colorScheme });

    test("the default appearance is still Earth Light", async ({ page }) => {
      await page.goto("/");

      expect(await applied(page)).toMatchObject({ ...DEFAULTS, colorScheme: "light" });
    });
  });
}

const COMBINATIONS = [
  { palette: "earth", mode: "light" },
  { palette: "earth", mode: "dark" },
  { palette: "warm", mode: "light" },
  { palette: "warm", mode: "dark" },
] as const;

test("each combination restores to the pixels its attributes produce", async ({
  page,
  browser,
}, testInfo) => {
  const baseURL = testInfo.project.use.baseURL!;

  /* Taken from the page itself, so no colour literal is duplicated here. */
  await page.goto("/");
  const reference: Record<string, { page: string; text: string }> = {};
  for (const { palette, mode } of COMBINATIONS) {
    await page.evaluate(([p, m]) => {
      document.documentElement.dataset.palette = p;
      document.documentElement.dataset.mode = m;
    }, [palette, mode]);

    const tokens = await resolveTokens(page, ["--page", "--text"]);
    reference[`${palette} ${mode}`] = {
      page: format(tokens["--page"]!),
      text: format(tokens["--text"]!),
    };
  }

  /* If the four combinations did not actually differ, the comparisons below
     would pass while proving nothing. */
  expect(new Set(Object.values(reference).map((entry) => entry.page)).size).toBe(4);

  for (const { palette, mode } of COMBINATIONS) {
    const context = await browser.newContext({ baseURL });
    await seed(context, { "adc:palette": palette, "adc:mode": mode });
    const restored = await context.newPage();
    await restored.goto("/");

    expect(await applied(restored)).toMatchObject({ palette, mode, colorScheme: mode });

    const tokens = await resolveTokens(restored, ["--page", "--text"]);
    expect(
      { page: format(tokens["--page"]!), text: format(tokens["--text"]!) },
      `restored ${palette} ${mode} must resolve exactly as the attributes do`,
    ).toEqual(reference[`${palette} ${mode}`]);

    await context.close();
  }
});

const STEPS = [
  ["0.875", "14px"],
  ["1", "16px"],
  ["1.125", "18px"],
  ["1.25", "20px"],
  ["1.375", "22px"],
] as const;

for (const [value, fontSize] of STEPS) {
  test(`restores text size ${value} · body ${fontSize}`, async ({ page, context }) => {
    await seed(context, { "adc:ts": value });
    await page.goto("/");

    expect(await applied(page)).toMatchObject({ ...DEFAULTS, ts: value, bodyFontSize: fontSize });
  });
}

const CASES = [
  { label: "nothing stored", seeded: {}, expected: DEFAULTS },
  {
    label: "palette alone",
    seeded: { "adc:palette": "warm" },
    expected: { ...DEFAULTS, palette: "warm" },
  },
  {
    label: "mode alone",
    seeded: { "adc:mode": "dark" },
    expected: { ...DEFAULTS, mode: "dark" },
  },
  {
    label: "text size alone",
    seeded: { "adc:ts": "1.25" },
    expected: { ...DEFAULTS, ts: "1.25" },
  },
  {
    label: "empty strings",
    seeded: { "adc:palette": "", "adc:mode": "", "adc:ts": "" },
    expected: DEFAULTS,
  },
  {
    label: "unknown values",
    seeded: { "adc:palette": "sepia", "adc:mode": "midnight", "adc:ts": "3" },
    expected: DEFAULTS,
  },
  {
    label: "wrong case",
    seeded: { "adc:palette": "EARTH", "adc:mode": "Dark", "adc:ts": "1" },
    expected: DEFAULTS,
  },
  { label: "a near-miss number", seeded: { "adc:ts": "1.0" }, expected: DEFAULTS },
  { label: "a padded number", seeded: { "adc:ts": " 1.125 " }, expected: DEFAULTS },
  {
    label: "an invalid mode beside a valid palette and text size",
    seeded: { "adc:palette": "warm", "adc:mode": "banana", "adc:ts": "1.375" },
    expected: { palette: "warm", mode: "light", ts: "1.375" },
  },
  {
    label: "an invalid palette beside a valid mode and text size",
    seeded: { "adc:palette": "", "adc:mode": "dark", "adc:ts": "0.875" },
    expected: { palette: "earth", mode: "dark", ts: "0.875" },
  },
] as const;

for (const { label, seeded, expected } of CASES) {
  test(`falls back independently · ${label}`, async ({ page, context }) => {
    await seed(context, seeded);
    await page.goto("/");

    expect(await applied(page)).toMatchObject(expected);
  });
}

test("survives a localStorage accessor that throws", async ({ page, context }) => {
  await context.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new Error("storage is blocked for this document");
      },
    });
  });

  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");

  expect(await applied(page)).toMatchObject(DEFAULTS);
  expect(errors, errors.join(" | ")).toEqual([]);
});

test("survives a getItem that throws", async ({ page, context }) => {
  await context.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new Error("read failed");
    };
  });

  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");

  expect(await applied(page)).toMatchObject(DEFAULTS);
  expect(errors, errors.join(" | ")).toEqual([]);
});

test("stored preferences are left exactly as they were", async ({ page, context }) => {
  const seeded = { "adc:palette": "warm", "adc:mode": "dark", "adc:ts": "1.375" };
  await seed(context, seeded);
  await page.goto("/");

  expect(await storage(page)).toEqual({ entries: seeded, length: 3 });
});

test("an invalid value is applied as a default but not corrected in storage", async ({
  page,
  context,
}) => {
  const seeded = { "adc:palette": "sepia", "adc:mode": "dark" };
  await seed(context, seeded);
  await page.goto("/");

  expect(await applied(page)).toMatchObject({ palette: "earth", mode: "dark", ts: "1" });
  expect(await storage(page)).toEqual({ entries: seeded, length: 2 });
});

test("no default is written on a first visit", async ({ page }) => {
  await page.goto("/");

  expect(await storage(page)).toEqual({ entries: {}, length: 0 });
});

test("preferences survive a reload and a fresh document navigation", async ({ page }) => {
  await page.goto("/");
  expect(await applied(page)).toMatchObject(DEFAULTS);

  await page.evaluate(() => {
    window.localStorage.setItem("adc:palette", "warm");
    window.localStorage.setItem("adc:mode", "dark");
    window.localStorage.setItem("adc:ts", "1.125");
  });

  await page.reload();
  expect(await applied(page)).toMatchObject({
    palette: "warm",
    mode: "dark",
    ts: "1.125",
    colorScheme: "dark",
    bodyFontSize: "18px",
  });

  await page.goto("/");
  expect(await applied(page)).toMatchObject({ palette: "warm", mode: "dark", ts: "1.125" });
});

test.describe("with JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false });

  test("the page is complete at the static Earth Light default", async ({ page }) => {
    await page.goto("/");

    /* Locators rather than page.evaluate, which is unavailable here. */
    await expect(page.locator("html")).toHaveAttribute("data-palette", "earth");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "light");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("a.skip-link")).toHaveAttribute("href", "#content");
  });
});

test("no observed frame with paintable content showed the wrong appearance", async ({
  page,
  context,
}) => {
  await seed(context, { "adc:palette": "warm", "adc:mode": "dark", "adc:ts": "1.375" });

  await context.addInitScript(() => {
    const samples: Sample[] = [];
    window.__appearanceSamples = samples;

    const sample = () => {
      const root = document.documentElement;
      samples.push({
        hasBody: document.body !== null,
        palette: root.dataset.palette,
        mode: root.dataset.mode,
        ts: getComputedStyle(root).getPropertyValue("--ts").trim(),
      });
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });

  await page.goto("/");

  /* Waited for, not assumed: under load the page can reach `load` before any
     animation frame has run, and an empty sample set proves nothing. */
  await page.waitForFunction(() => (window.__appearanceSamples ?? []).some((s) => s.hasBody));

  const samples = await page.evaluate(() => window.__appearanceSamples ?? []);

  /*
   * Only frames with a <body> are judged: `background: var(--page)` applies to
   * `body`, so what paints before it exists is the document background, not
   * the page's first content paint.
   *
   * Bounded to the frames this run observed — a regression signal, not proof
   * that every late initialization would be caught.
   */
  const tuple = (entry: Sample) => `${entry.palette}/${entry.mode}/${entry.ts}`;
  const tuples = new Set(samples.filter((entry) => entry.hasBody).map(tuple));

  expect(
    [...tuples],
    "every observed frame with paintable content must already be warm/dark/1.375 — " +
      samples.map((entry) => `${entry.hasBody ? "body" : "nobody"} ${tuple(entry)}`).join(" | "),
  ).toEqual(["warm/dark/1.375"]);
});
