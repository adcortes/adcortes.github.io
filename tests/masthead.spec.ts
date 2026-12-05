import { expect, test } from "@playwright/test";

import { downloadCv, masthead } from "../src/content/profile";
import { format, normalise, resolveTokens } from "./support/contrast";

test("the masthead is a labelled region with the page's only h1", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("region", { name: "Introduction" })).toHaveCount(1);

  const heading = page.getByRole("heading", { level: 1 });
  await expect(page).toHaveTitle(/Adriana Cortes/);
  await expect(heading).toHaveCount(1);
  await expect(heading).toHaveText(`${masthead.name.lead} ${masthead.name.accent}`);
});

test("the masthead renders the content module's copy", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator(".masthead__role")).toHaveText(masthead.role);
  await expect(page.locator(".masthead__location")).toHaveText(masthead.location);
  await expect(page.locator(".lead")).toHaveText(masthead.lead);
  await expect(page.locator(".intro")).toHaveText(masthead.intro);
});

test("the portrait is square, eager and described", async ({ page }) => {
  await page.goto("/");

  const portrait = page.locator(".portrait");
  await expect(portrait).toHaveAttribute("alt", masthead.portraitAlt);
  await expect(portrait).toHaveAttribute("loading", "eager");
  await expect(portrait).toHaveAttribute("width", "600");
  await expect(portrait).toHaveAttribute("height", "600");

  /* Rendered at the design's size, and actually decoded. */
  const box = await portrait.boundingBox();
  expect(box?.width).toBeCloseTo(112, 0);
  expect(box?.height).toBeCloseTo(112, 0);

  expect(
    await portrait.evaluate((image: HTMLImageElement) => image.naturalWidth > 0),
    "the portrait did not load",
  ).toBe(true);
});

test("the CV action is a same-tab download of the published PDF", async ({ page }) => {
  await page.goto("/");

  const cv = page.locator(".masthead").getByRole("link", { name: downloadCv.label });
  await expect(cv).toBeVisible();
  await expect(cv).toHaveAttribute("href", downloadCv.href!);
  await expect(cv).toHaveAttribute("download", "");

  /* The file is served from this origin, which is what makes `download`
     effective at all: the attribute is ignored cross-origin. */
  await expect(cv).not.toHaveAttribute("target", "_blank");

  /* The page-wide ban on `href="#"` now lives in tests/anchors.spec.ts, as the
     gate on the temporary project-link placeholders. Here the subject is the
     masthead's own actions. */
  await expect(page.locator(".masthead a[href='#']")).toHaveCount(0);
});

test("the profile links open in a new tab and say so", async ({ page }) => {
  await page.goto("/");

  for (const label of ["LinkedIn", "GitHub"]) {
    const link = page.locator(".icon-link", { hasText: label });
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener");
    await expect(link).toHaveAccessibleName(`${label} (opens in a new tab)`);
    /* The brand mark beside the label, and the ↗ that says it leaves. */
    await expect(link.locator("> svg")).toHaveCount(1);
    await expect(link.locator(".external-mark")).toHaveCount(1);
  }
});

test("the name's accent word and the facts follow the surface tokens", async ({ page }) => {
  await page.goto("/");

  for (const palette of ["earth", "warm"]) {
    for (const mode of ["light", "dark"]) {
      await page.evaluate(
        ([p, m]) => {
          document.documentElement.dataset.palette = p;
          document.documentElement.dataset.mode = m;
        },
        [palette, mode],
      );

      const tokens = await resolveTokens(page, [
        "--accent",
        "--text-muted",
        "--button-bg",
        "--button-text",
      ]);
      const measured = await page.evaluate(() => {
        const colour = (selector: string) =>
          getComputedStyle(document.querySelector(selector)!).color;
        return {
          accentWord: colour(".display em"),
          role: colour(".masthead__role"),
          location: colour(".masthead__location"),
          buttonText: colour(".btn"),
          buttonBackground: getComputedStyle(document.querySelector(".btn")!).backgroundColor,
        };
      });

      const where = `${palette} ${mode}`;
      const expected = {
        accentWord: format(tokens["--accent"]!),
        role: format(tokens["--accent"]!),
        location: format(tokens["--text-muted"]!),
        buttonText: format(tokens["--button-text"]!),
        buttonBackground: format(tokens["--button-bg"]!),
      };

      for (const [role, value] of Object.entries(measured)) {
        expect(normalise(value), `${where} · ${role}`).toBe(
          expected[role as keyof typeof expected],
        );
      }
    }
  }
});

test("the composition stacks below the desktop breakpoint", async ({ page }) => {
  await page.goto("/");

  const column = async () =>
    page.evaluate(() => ({
      identity: getComputedStyle(document.querySelector(".masthead__identity")!).gridColumnStart,
      intro: getComputedStyle(document.querySelector(".masthead__intro")!).gridColumnStart,
    }));

  await page.setViewportSize({ width: 1440, height: 900 });
  expect(await column()).toEqual({ identity: "1", intro: "8" });

  await page.setViewportSize({ width: 834, height: 1100 });
  expect(await column()).toEqual({ identity: "1", intro: "1" });
});
