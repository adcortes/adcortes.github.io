import { expect, test } from "@playwright/test";

import { work } from "../src/content/work";

/*
 * The three project illustrations.
 *
 * They are decorative by design: each is one `role="img"` figure whose
 * aria-label is the whole of what assistive technology gets, and every shape
 * inside is hidden. The rest of what is asserted here is what the drawings
 * would fail at silently — a label that grows with the text-size control, a
 * token that resolves to nothing in one of the four palette combinations, and
 * movement that the panel's overflow clips.
 */

const ARTWORKS = work.projects.map((project) => project.artwork);

const COMBINATIONS = [
  ["earth", "light"],
  ["earth", "dark"],
  ["warm", "light"],
  ["warm", "dark"],
] as const;

test("each project has one figure, named and with its shapes hidden", async ({ page }) => {
  await page.goto("/");

  for (const artwork of ARTWORKS) {
    const figure = page.locator(`.art--${artwork.id}`);
    await expect(figure).toHaveRole("img");
    await expect(figure).toHaveAccessibleName(artwork.label);
    await expect(figure.locator("> *")).toHaveAttribute("aria-hidden", "true");
  }
});

test("the illustrations carry no text the page does not already say", async ({ page }) => {
  await page.goto("/");

  /* Everything inside the stage is aria-hidden, so the figure's accessible
     name must not pick up BCN, 09:30 or any of the rest. */
  for (const artwork of ARTWORKS) {
    const name = await page.locator(`.art--${artwork.id}`).ariaSnapshot();
    expect(name).not.toMatch(/BCN|AMS|09:30|€148/);
  }
});

test("illustration labels do not grow with the text-size control", async ({ page }) => {
  await page.goto("/");

  const route = page.locator(".pass__route");
  const before = await route.evaluate((el) => getComputedStyle(el).fontSize);

  /* Stepped to the top of the scale rather than counted from the configured
     start: the ceiling is a property of the scale, the start is not. */
  const increase = page.locator('[data-ts="increase"]');
  while (!(await increase.isDisabled())) await increase.click();
  await expect(page.locator('[data-ts="reset"]')).toHaveText("138%");

  expect(await route.evaluate((el) => getComputedStyle(el).fontSize)).toBe(before);
  expect(before).toBe("12px");
});

test("every artwork token resolves in all four combinations", async ({ page }) => {
  await page.goto("/");

  const TOKENS = [
    "--art-panel",
    "--art-ink",
    "--art-accent",
    "--art-soft",
    "--art-line",
    "--art-paper",
    "--art-ticket",
  ];

  for (const [palette, mode] of COMBINATIONS) {
    await page.evaluate(
      ([p, m]) => {
        document.documentElement.dataset.palette = p;
        document.documentElement.dataset.mode = m;
      },
      [palette, mode],
    );

    const resolved = await page.evaluate((tokens) => {
      const probe = document.createElement("span");
      document.body.append(probe);
      const values = tokens.map((token) => {
        probe.style.color = `var(${token})`;
        return [token, getComputedStyle(probe).color];
      });
      probe.remove();
      return values;
    }, TOKENS);

    for (const [token, value] of resolved) {
      expect(value, `${token} in ${palette} ${mode}`).toMatch(/^(rgb|oklab|color)\(/);
    }
  }
});

/* Mobile drops the sticky positioning, which is also what makes the panel the
   stage's positioning context — get that wrong and the panel draws empty.
   This asks where the picture is, not whether its edges are trimmed: the
   mobile panel is shorter than the email frame, and the approved design
   crops it there. */
const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
] as const;

for (const viewport of VIEWPORTS) {
  test(`the illustrations are drawn in their panel · ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/");

    for (const artwork of ARTWORKS) {
      const panel = page.locator(`.art--${artwork.id}`);
      await panel.scrollIntoViewIfNeeded();

      const outside = await panel.evaluate((element) => {
        const bounds = element.getBoundingClientRect();
        return [...element.querySelectorAll("*")].filter((shape) => {
          const box = shape.getBoundingClientRect();
          return box.bottom < bounds.top || box.top > bounds.bottom;
        }).length;
      });

      expect(outside, `${artwork.id} is drawn in its own panel`).toBe(0);
    }
  });
}

test("nothing moves far enough for the panel to clip it", async ({ page }) => {
  await page.goto("/");

  for (const artwork of ARTWORKS) {
    const project = page.locator(`.project--${artwork.id}`);
    await project.scrollIntoViewIfNeeded();

    const panel = page.locator(`.art--${artwork.id}`);

    await project.locator("h3").hover();
    /* Longest enter transition is 600ms, plus its 60ms delay. */
    await page.waitForTimeout(900);

    /* The smallest gap between any shape's edge and the panel's. Negative
       means the panel's overflow is cutting the picture. */
    const slack = await panel.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return [...element.querySelectorAll("*")].map((shape) => {
        const box = shape.getBoundingClientRect();
        return Math.min(
          box.top - bounds.top,
          box.left - bounds.left,
          bounds.bottom - box.bottom,
          bounds.right - box.right,
        );
      });
    });

    expect(Math.min(...slack), `${artwork.id} stays inside its panel`).toBeGreaterThan(-1);
  }
});
