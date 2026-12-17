import { readdir } from "node:fs/promises";
import { resolve } from "node:path";

import { expect, test, type BrowserContext, type Page } from "@playwright/test";

import { appearance, appearanceDefaults } from "../src/content/site";
import { format, resolveTokens } from "./support/contrast";

/*
 * Restoring a preference, and the controls that set one. Preferences are
 * seeded through the test context where a test needs to start from a stored
 * value rather than from a control. Ordering against the CSP meta and the
 * generated hash belong to tests/csp.spec.ts.
 */

const DIST = resolve(process.cwd(), "dist");

/* Read from the configuration, never restated: these tests have to fail when
   site.ts and what ships disagree, which they cannot do if they carry their
   own copy of the answer. */
const DEFAULTS = {
  palette: appearanceDefaults.palette,
  mode: appearanceDefaults.mode,
  ts: appearanceDefaults.textSize,
} as const;

/* The palette that is not the configured default. A test about *restoring* a
   stored palette has to seed this one: seeding the default would pass with no
   restore happening at all. */
const STORED_PALETTE = appearance.palette.options.find(
  (option) => option.id !== appearanceDefaults.palette,
)!;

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

/* The rounding the controls apply to every step. */
const percent = (value: string) => `${Math.round(parseFloat(value) * 100)}%`;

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

/*
 * Asserted behaviourally, not textually. The controls live in the same file as
 * the restore, because the storage keys, the three allowlists and the text-size
 * steps are one contract. So "the source contains no setItem" would say
 * nothing: what matters is that nothing is written until a visitor chooses
 * something, and that is what this watches.
 */
test("nothing is written to storage before a visitor chooses anything", async ({
  page,
  context,
}) => {
  await context.addInitScript(() => {
    const writes: string[] = [];
    (window as unknown as { __writes: string[] }).__writes = writes;

    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      writes.push(`${key}=${value}`);
      return setItem.call(this, key, value);
    };
    const removeItem = Storage.prototype.removeItem;
    Storage.prototype.removeItem = function (key) {
      writes.push(`remove ${key}`);
      return removeItem.call(this, key);
    };
    const clear = Storage.prototype.clear;
    Storage.prototype.clear = function () {
      writes.push("clear");
      return clear.call(this);
    };
  });

  await page.goto("/");
  /* Reflecting the restored state onto the controls happens at
     DOMContentLoaded; nothing may be persisted there either. */
  await expect(page.locator("html")).toHaveAttribute("data-appearance-ready", "");

  expect(await page.evaluate(() => (window as unknown as { __writes: string[] }).__writes)).toEqual(
    [],
  );
});

test("with nothing stored the page is exactly what site.ts configures", async ({ page }) => {
  await page.goto("/");

  expect(await applied(page)).toMatchObject({ ...DEFAULTS, colorScheme: DEFAULTS.mode });
});

for (const colorScheme of ["dark", "light"] as const) {
  test.describe(`with the OS colour preference set to ${colorScheme}`, () => {
    test.use({ colorScheme });

    /* The OS preference is deliberately not consulted: the configured default
       holds whichever way it is set. */
    test("the configured default holds", async ({ page }) => {
      await page.goto("/");

      expect(await applied(page)).toMatchObject({ ...DEFAULTS, colorScheme: DEFAULTS.mode });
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
    await page.evaluate(
      ([p, m]) => {
        document.documentElement.dataset.palette = p;
        document.documentElement.dataset.mode = m;
      },
      [palette, mode],
    );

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
    seeded: { "adc:palette": STORED_PALETTE.id },
    expected: { ...DEFAULTS, palette: STORED_PALETTE.id },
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
    seeded: { "adc:palette": "EARTH", "adc:mode": "Dark", "adc:ts": "1.0" },
    expected: DEFAULTS,
  },
  { label: "a near-miss number", seeded: { "adc:ts": "1.0" }, expected: DEFAULTS },
  { label: "a padded number", seeded: { "adc:ts": " 1.125 " }, expected: DEFAULTS },
  {
    label: "an invalid mode beside a valid palette and text size",
    seeded: { "adc:palette": STORED_PALETTE.id, "adc:mode": "banana", "adc:ts": "1.375" },
    expected: { palette: STORED_PALETTE.id, mode: DEFAULTS.mode, ts: "1.375" },
  },
  {
    label: "an invalid palette beside a valid mode and text size",
    seeded: { "adc:palette": "", "adc:mode": "dark", "adc:ts": "0.875" },
    expected: { palette: DEFAULTS.palette, mode: "dark", ts: "0.875" },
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
  const seeded = { "adc:palette": STORED_PALETTE.id, "adc:mode": "dark", "adc:ts": "1.375" };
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

  expect(await applied(page)).toMatchObject({ ...DEFAULTS, mode: "dark" });
  expect(await storage(page)).toEqual({ entries: seeded, length: 2 });
});

test("no default is written on a first visit", async ({ page }) => {
  await page.goto("/");

  expect(await storage(page)).toEqual({ entries: {}, length: 0 });
});

test("preferences survive a reload and a fresh document navigation", async ({ page }) => {
  await page.goto("/");
  expect(await applied(page)).toMatchObject(DEFAULTS);

  await page.evaluate((palette) => {
    window.localStorage.setItem("adc:palette", palette);
    window.localStorage.setItem("adc:mode", "dark");
    window.localStorage.setItem("adc:ts", "1.125");
  }, STORED_PALETTE.id);

  await page.reload();
  expect(await applied(page)).toMatchObject({
    palette: STORED_PALETTE.id,
    mode: "dark",
    ts: "1.125",
    colorScheme: "dark",
    bodyFontSize: "18px",
  });

  await page.goto("/");
  expect(await applied(page)).toMatchObject({
    palette: STORED_PALETTE.id,
    mode: "dark",
    ts: "1.125",
  });
});

test.describe("with JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false });

  test("the page is complete at the static configured default", async ({ page }) => {
    await page.goto("/");

    /* Locators rather than page.evaluate, which is unavailable here. */
    await expect(page.locator("html")).toHaveAttribute("data-palette", DEFAULTS.palette);
    await expect(page.locator("html")).toHaveAttribute("data-mode", DEFAULTS.mode);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("a.skip-link")).toHaveAttribute("href", "#content");
  });
});

test("no observed frame with paintable content showed the wrong appearance", async ({
  page,
  context,
}) => {
  await seed(context, { "adc:palette": STORED_PALETTE.id, "adc:mode": "dark", "adc:ts": "1.375" });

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
  const expected = `${STORED_PALETTE.id}/dark/1.375`;

  expect(
    [...tuples],
    `every observed frame with paintable content must already be ${expected} — ` +
      samples.map((entry) => `${entry.hasBody ? "body" : "nobody"} ${tuple(entry)}`).join(" | "),
  ).toEqual([expected]);
});

/*
 * The controls.
 *
 * They are gated on [data-appearance-ready], which the script sets only after
 * it has reflected the restored state onto them — so a visible control is
 * always a control showing the truth.
 */

const MODE_TOGGLE = "[data-mode-toggle]";
const PALETTE_TOGGLE = "[data-palette-toggle]";
const POPOVER = "[data-palette-popover]";

test.describe("the appearance controls", () => {
  test("the light/dark button applies, reflects and persists the mode", async ({
    page,
    context,
  }) => {
    /* Seeded light: what is under test is the transition, not the default. */
    await seed(context, { "adc:mode": "light" });
    await page.goto("/");

    const toggle = page.locator(MODE_TOGGLE);
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(toggle).toHaveAccessibleName("Dark mode");

    await toggle.click();

    await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => window.localStorage.getItem("adc:mode"))).toBe("dark");

    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-mode", "light");
    expect(await page.evaluate(() => window.localStorage.getItem("adc:mode"))).toBe("light");
  });

  test("the text-size pill steps, resets, announces and persists", async ({ page, context }) => {
    /* Seeded at 100% rather than started from the configured default: what is
       under test here is the scale, which does not move when site.ts does. */
    await seed(context, { "adc:ts": "1" });
    await page.goto("/");

    const decrease = page.locator('[data-ts="decrease"]');
    const reset = page.locator('[data-ts="reset"]');
    const increase = page.locator('[data-ts="increase"]');
    const status = page.locator("[data-ts-status]");

    await expect(reset).toHaveText("100%");
    await expect(reset).toHaveAccessibleName("Reset text size (currently 100%)");

    await increase.click();
    await expect(reset).toHaveText("113%");
    await expect(reset).toHaveAccessibleName("Reset text size (currently 113%)");
    await expect(status).toHaveText("Text size 113%");
    await expect(page.locator("body")).toHaveCSS("font-size", "18px");
    expect(await page.evaluate(() => window.localStorage.getItem("adc:ts"))).toBe("1.125");

    await decrease.click();
    await decrease.click();
    await expect(reset).toHaveText("88%");
    await expect(page.locator("body")).toHaveCSS("font-size", "14px");

    /* Reset returns to the configured default, not to wherever it started. */
    await reset.click();
    await expect(reset).toHaveText(percent(appearanceDefaults.textSize));
    expect(await page.evaluate(() => window.localStorage.getItem("adc:ts"))).toBe(
      appearanceDefaults.textSize,
    );
  });

  test("the pill's ends disable, and keep focus inside the control", async ({ page, context }) => {
    await seed(context, { "adc:ts": "1" });
    await page.goto("/");

    const reset = page.locator('[data-ts="reset"]');
    const increase = page.locator('[data-ts="increase"]');
    const decrease = page.locator('[data-ts="decrease"]');

    /* Three steps up from 100% is the top of the scale. */
    await increase.click();
    await increase.click();
    await expect(increase).toBeEnabled();
    await increase.click();

    await expect(increase).toBeDisabled();
    await expect(reset).toHaveText("138%");
    /* A disabled button cannot hold focus, and the document would otherwise
       take it — dropping a keyboard visitor back to the top of the page. */
    await expect(reset).toBeFocused();

    await decrease.click();
    await expect(increase).toBeEnabled();

    /* 125% down to the 88% floor. */
    for (let step = 0; step < 3; step += 1) await decrease.click();
    await expect(decrease).toBeDisabled();
    await expect(reset).toBeFocused();
  });

  test("a restored preference is what the controls show", async ({ page, context }) => {
    await seed(context, {
      "adc:palette": STORED_PALETTE.id,
      "adc:mode": "dark",
      "adc:ts": "1.25",
    });
    await page.goto("/");

    await expect(page.locator(MODE_TOGGLE)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-ts="reset"]')).toHaveText("125%");
    await expect(page.locator(PALETTE_TOGGLE)).toHaveAccessibleName(
      `Colour palette: ${STORED_PALETTE.label}`,
    );
    await expect(
      page.locator(`[data-palette-option][value="${STORED_PALETTE.id}"]`),
    ).toHaveAttribute("aria-pressed", "true");
  });

  test("the palette selector applies, renames its button and persists", async ({
    page,
    context,
  }) => {
    await seed(context, { "adc:palette": "earth" });
    await page.goto("/");

    const toggle = page.locator(PALETTE_TOGGLE);
    await expect(toggle).toHaveAccessibleName("Colour palette: Earth");

    await toggle.click();
    await expect(page.locator(POPOVER)).toBeVisible();

    const earth = page.getByRole("button", { name: "Earth", exact: true });
    const warm = page.getByRole("button", { name: "Warm", exact: true });

    /* The whole row is the button; the swatches and the check are decorative,
       so the palette's name is its accessible name. */
    await expect(earth).toHaveAttribute("aria-pressed", "true");
    await expect(warm).toHaveAttribute("aria-pressed", "false");

    await warm.click();

    await expect(page.locator("html")).toHaveAttribute("data-palette", "warm");
    await expect(toggle).toHaveAccessibleName("Colour palette: Warm");
    expect(await page.evaluate(() => window.localStorage.getItem("adc:palette"))).toBe("warm");

    await expect(page.locator(POPOVER)).toBeHidden();
    await expect(toggle).toBeFocused();

    await toggle.click();
    await expect(warm).toHaveAttribute("aria-pressed", "true");
    await expect(earth).toHaveAttribute("aria-pressed", "false");
  });

  test("the options are a labelled group and are gone when it is closed", async ({ page }) => {
    await page.goto("/");

    const group = page.getByRole("group", { name: appearance.palette.group });

    /* Closed, the options are in the markup but out of the accessibility tree
       and out of the tab order — `getByRole` matches neither. */
    await expect(page.locator("[data-palette-option]")).toHaveCount(
      appearance.palette.options.length,
    );
    await expect(group).toHaveCount(0);
    for (const option of appearance.palette.options) {
      await expect(page.getByRole("button", { name: option.label, exact: true })).toHaveCount(0);
    }

    await page.locator(PALETTE_TOGGLE).click();

    await expect(group).toBeVisible();
    for (const option of appearance.palette.options) {
      await expect(group.getByRole("button", { name: option.label, exact: true })).toBeVisible();
    }
    await expect(group.getByRole("button")).toHaveCount(appearance.palette.options.length);
  });

  /* Seeding is no help here: an init script runs again on the reload and would
     put back what the clicks just changed. The test picks the other side of
     every control instead, so it says nothing about which side is configured. */
  test("a chosen appearance survives a reload", async ({ page }) => {
    const otherMode = DEFAULTS.mode === "dark" ? "light" : "dark";

    await page.goto("/");

    await page.locator(MODE_TOGGLE).click();
    await page.locator('[data-ts="increase"]').click();
    await page.locator(PALETTE_TOGGLE).click();
    await page.getByRole("button", { name: STORED_PALETTE.label, exact: true }).click();

    const chosen = await applied(page);
    await page.reload();

    expect(await applied(page)).toMatchObject({
      palette: STORED_PALETTE.id,
      mode: otherMode,
      ts: chosen.ts,
    });
    await expect(page.locator(MODE_TOGGLE)).toHaveAttribute(
      "aria-pressed",
      String(otherMode === "dark"),
    );
    await expect(page.locator('[data-ts="reset"]')).toHaveText(percent(chosen.ts));
  });

  test("the swatches draw both palettes at once, from tokens", async ({ page }) => {
    await page.goto("/");
    await page.locator(PALETTE_TOGGLE).click();

    /* The point of the swatch tokens: each strip shows its own palette's
       colours whichever palette is in use, which no semantic role can
       express. */
    const [earth, warm] = await page.evaluate(() => {
      const strip = (selector: string) =>
        [...document.querySelectorAll(`${selector} span`)].map(
          (span) => getComputedStyle(span).backgroundColor,
        );
      return [strip(".swatches--earth"), strip(".swatches--warm")];
    });

    expect(earth).toHaveLength(5);
    expect(warm).toHaveLength(5);
    expect(new Set(earth).size).toBe(5);
    expect(new Set(warm).size).toBe(5);
    /* No swatch is transparent, which is what a dropped `style` attribute or a
       missing token would leave behind. */
    for (const colour of [...earth, ...warm]) {
      expect(colour).toMatch(/^rgb\(/);
      expect(colour).not.toBe("rgba(0, 0, 0, 0)");
    }
    expect(earth).not.toEqual(warm);
  });
});

test.describe("the palette popover's keyboard and focus behaviour", () => {
  test("opens with focus on the trigger and the options next in tab order", async ({ page }) => {
    await page.goto("/");

    const toggle = page.locator(PALETTE_TOGGLE);
    await toggle.focus();
    await page.keyboard.press("Enter");

    await expect(page.locator(POPOVER)).toBeVisible();
    await expect(toggle, "opening must not move focus").toBeFocused();

    for (const option of appearance.palette.options) {
      await page.keyboard.press("Tab");
      await expect(page.getByRole("button", { name: option.label, exact: true })).toBeFocused();
    }
  });

  test("Space on an option selects it, closes and restores focus", async ({ page, context }) => {
    await seed(context, { "adc:palette": "earth" });
    await page.goto("/");

    const toggle = page.locator(PALETTE_TOGGLE);
    await toggle.focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");

    await expect(page.locator("html")).toHaveAttribute("data-palette", "warm");
    await expect(page.locator(POPOVER)).toBeHidden();
    await expect(toggle).toBeFocused();
  });

  test("closes on Escape and on a second activation of the trigger", async ({ page }) => {
    await page.goto("/");

    const toggle = page.locator(PALETTE_TOGGLE);
    await toggle.click();
    await expect(page.locator(POPOVER)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.locator(POPOVER)).toBeHidden();
    await expect(toggle).toBeFocused();

    await toggle.click();
    await expect(page.locator(POPOVER)).toBeVisible();
    await toggle.click();
    await expect(page.locator(POPOVER)).toBeHidden();
  });

  test("a click outside dismisses it", async ({ page }) => {
    await page.goto("/");

    await page.locator(PALETTE_TOGGLE).click();
    await expect(page.locator(POPOVER)).toBeVisible();

    await page.locator("h1").click();
    await expect(page.locator(POPOVER)).toBeHidden();
  });

  test("tabbing out dismisses it without pulling focus back", async ({ page }) => {
    await page.goto("/");

    await page.locator(PALETTE_TOGGLE).click();
    await expect(page.locator(POPOVER)).toBeVisible();

    await page.locator("h1").evaluate((heading) => {
      heading.setAttribute("tabindex", "-1");
      (heading as HTMLElement).focus();
    });

    await expect(page.locator(POPOVER)).toBeHidden();
    /* Hiding a popover restores focus to its invoker only while it still holds
       focus. Focus has already left, so it must stay where the visitor put it. */
    await expect(page.locator("h1")).toBeFocused();
  });

  test("the invoker's expanded state follows the popover", async ({ page }) => {
    await page.goto("/");

    const toggle = page.locator(PALETTE_TOGGLE);
    await expect(toggle).toHaveAttribute("aria-controls", "palette-popover");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    /* A group of toggle buttons, not a dialog or a menu. */
    await expect(toggle).not.toHaveAttribute("aria-haspopup");

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");

    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});

test.describe("the compact popover's layout", () => {
  /* The widths where a full palette name and five swatches stop fitting on
     one line. */
  for (const width of [320, 390]) {
    test(`fits at ${width}px with text at 138%`, async ({ page, context }) => {
      await seed(context, { "adc:ts": "1.375" });
      await page.setViewportSize({ width, height: 720 });
      await page.goto("/");

      await page.locator(PALETTE_TOGGLE).click();
      const popover = page.locator(POPOVER);
      await expect(popover).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, "no horizontal overflow").toBeLessThanOrEqual(0);

      const box = (await popover.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);

      for (const option of appearance.palette.options) {
        const row = page.getByRole("button", { name: option.label, exact: true });
        const name = row.locator(".palette-option__name");

        /* Wrapped, never clipped. */
        expect(
          await name.evaluate((element) => element.scrollWidth - element.clientWidth),
        ).toBeLessThanOrEqual(1);

        const rowBox = (await row.boundingBox())!;
        expect(rowBox.height, "the whole row stays a 44px target").toBeGreaterThanOrEqual(44);
      }
    });
  }
});

test.describe("without JavaScript the controls are absent, not inert", () => {
  test.use({ javaScriptEnabled: false });

  test("no appearance control is rendered", async ({ page }) => {
    await page.goto("/");

    for (const selector of [
      MODE_TOGGLE,
      PALETTE_TOGGLE,
      '[data-ts="increase"]',
      "[data-back-to-top]",
    ]) {
      await expect(page.locator(selector), selector).toBeHidden();
    }
  });
});

/*
 * The configuration contract. `appearanceDefaults` names a palette and a text
 * size that live in lists TypeScript cannot see — the ids are in a labels
 * object, the steps are in a plain-JavaScript file this build does not
 * type-check. These two tests are what stands in for that type.
 */
test("the configured palette is one the site can actually render", async ({ page }) => {
  expect(appearance.palette.options.map((option) => option.id)).toContain(
    appearanceDefaults.palette,
  );

  await page.goto("/");
  /* Not just declared — the tokens for it resolve, and the control opens on it. */
  await expect(page.locator("html")).toHaveAttribute("data-palette", appearanceDefaults.palette);
  await expect(
    page.locator(`[data-palette-option][value="${appearanceDefaults.palette}"]`),
  ).toHaveAttribute("aria-pressed", "true");
});

test("the configured text size is one the control can step to", async ({ page }) => {
  await page.goto("/");

  /* The reset button announces the current step, so the steps the control
     knows are reachable through it. Stepping down to the floor and back up
     enumerates them without the test holding its own copy of the list. */
  const reset = page.locator('[data-ts="reset"]');
  const decrease = page.locator('[data-ts="decrease"]');
  const increase = page.locator('[data-ts="increase"]');

  await expect(reset).toHaveText(percent(appearanceDefaults.textSize));

  const steps = new Set<string>();
  while (!(await decrease.isDisabled())) await decrease.click();
  steps.add((await reset.textContent())!);
  while (!(await increase.isDisabled())) {
    await increase.click();
    steps.add((await reset.textContent())!);
  }

  expect([...steps]).toContain(percent(appearanceDefaults.textSize));
});

/*
 * Appearance is site-wide: the same three controls on every page, one instance
 * of each — a second copy would be a second tab stop for one preference.
 *
 * Every width, because below 640px the pill collapses into the menu panel on
 * the pages that have one, and the statement pages have no menu to open.
 */

const ROUTES = ["/", "/404", "/accessibility", "/privacy", "/email-foundry"] as const;

const VIEWPORTS = [
  { label: "mobile", width: 390, height: 800 },
  { label: "tablet", width: 834, height: 900 },
  { label: "desktop", width: 1280, height: 900 },
] as const;

for (const route of ROUTES) {
  for (const viewport of VIEWPORTS) {
    test(`every appearance control is reachable · ${route} · ${viewport.label}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(route);
      await expect(page.locator("html")).toHaveAttribute("data-appearance-ready", "");

      const sizer = page.locator('[data-ts="reset"]');
      const mode = page.locator("[data-mode-toggle]");
      const palette = page.locator("[data-palette-toggle]");

      for (const control of [sizer, mode, palette]) await expect(control).toHaveCount(1);

      await expect(mode).toBeVisible();
      await expect(palette).toBeVisible();

      /* Below 640px the pill is behind the menu button on the two pages that
         carry the home header. The rest have no menu, so theirs stays on
         screen. */
      const behindMenu = (route === "/" || route === "/email-foundry") && viewport.width < 640;
      if (behindMenu) {
        await expect(sizer).toBeHidden();
        await page.locator("[data-menu-toggle]").click();
      }
      await expect(sizer).toBeVisible();

      /* Reached and operated from the keyboard, with a name that says what it
         does — the pill's names carry the current value. */
      await expect(mode).toHaveAccessibleName(appearance.mode);
      await expect(sizer).toHaveAccessibleName(appearance.textReset.replace("{value}", "100%"));
      await expect(palette).toHaveAccessibleName(/^Colour palette: /);

      await page.locator('[data-ts="increase"]').focus();
      await page.keyboard.press("Enter");
      await expect(page.locator("html")).toHaveAttribute("style", /--ts:\s*1\.125/);

      await mode.focus();
      await page.keyboard.press("Enter");
      await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");

      await palette.focus();
      await page.keyboard.press("Enter");
      const option = page.locator('[data-palette-option][aria-pressed="false"]').first();
      await expect(option).toBeVisible();
      await option.click();
      await expect(page.locator("html")).toHaveAttribute("data-palette", STORED_PALETTE.id);
    });
  }
}

/* The back-to-top returns to the masthead, which only the home page has. */
test("the back-to-top is the home page's alone", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-back-to-top]")).toHaveCount(1);

  for (const route of ["/404", "/accessibility", "/privacy", "/email-foundry"]) {
    await page.goto(route);
    await expect(page.locator("[data-back-to-top]")).toHaveCount(0);
    await expect(page.locator('a[href="#top"]')).toHaveCount(0);
  }
});

/* A preference set on one page is the same preference on the next. */
test("a choice made on the statement page holds on the home page", async ({ page }) => {
  await page.goto("/accessibility");
  await page.locator("[data-mode-toggle]").click();
  await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");

  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
  await expect(page.locator("[data-mode-toggle]")).toHaveAttribute("aria-pressed", "true");
});

/* Without scripting the controls change nothing, so they are absent rather
   than present and inert — on every page, not only the home page. */
test.describe("with JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false });

  test("no appearance control is rendered on any page", async ({ page }) => {
    for (const route of ROUTES) {
      await page.goto(route);
      await expect(page.locator("[data-mode-toggle]")).toBeHidden();
      await expect(page.locator("[data-palette-toggle]")).toBeHidden();
      await expect(page.locator('[data-ts="reset"]')).toBeHidden();
    }
  });
});
