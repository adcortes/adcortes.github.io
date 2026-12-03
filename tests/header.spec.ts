import { expect, test, type Page } from "@playwright/test";

import { format, normalise, resolveTokens } from "./support/contrast";

const DESKTOP = { width: 1440, height: 900 };
const TABLET = { width: 834, height: 1100 };
const MOBILE = { width: 390, height: 844 };

const nav = (page: Page) => page.locator("#primary-nav");
const toggle = (page: Page) => page.locator("[data-menu-toggle]");

test("the header is one nav, one wordmark and the four links in content order", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page.locator("header nav")).toHaveCount(1);
  await expect(nav(page)).toHaveAttribute("aria-label", "Primary");
  await expect(nav(page).locator("a")).toHaveText(["Profile", "Work", "Experience", "Contact"]);

  /* The footer carries a second, decorative wordmark. */
  const wordmark = page.locator("header .wordmark");
  await expect(wordmark).toHaveAttribute("href", "#top");
  await expect(wordmark).toHaveAccessibleName("adcortes, back to top");
  await expect(page.locator("#top")).toHaveCount(1);
});

test("icons are hidden from assistive technology", async ({ page }) => {
  await page.goto("/");

  const icons = page.locator("svg");
  const count = await icons.count();
  expect(count).toBeGreaterThan(0);

  for (let index = 0; index < count; index += 1) {
    await expect(icons.nth(index)).toHaveAttribute("aria-hidden", "true");
    await expect(icons.nth(index)).toHaveAttribute("focusable", "false");
  }
});

test.describe("desktop", () => {
  test.use({ viewport: DESKTOP });

  test("the navigation is inline and there is no menu button", async ({ page }) => {
    await page.goto("/");

    await expect(nav(page)).toBeVisible();
    await expect(toggle(page)).toBeHidden();
  });

  test("the skip link, wordmark and nav are the first tab stops", async ({ page }) => {
    await page.goto("/");

    const order: string[] = [];
    for (let index = 0; index < 3; index += 1) {
      await page.keyboard.press("Tab");
      order.push(await page.evaluate(() => document.activeElement?.textContent?.trim() ?? ""));
    }

    expect(order).toEqual(["Skip to content", "adcortes.", "Profile"]);
  });
});

for (const [name, viewport] of [
  ["tablet", TABLET],
  ["mobile", MOBILE],
] as const) {
  test.describe(name, () => {
    test.use({ viewport });

    test("the navigation collapses behind the menu button", async ({ page }) => {
      await page.goto("/");

      await expect(toggle(page)).toBeVisible();
      await expect(nav(page)).toBeHidden();
      await expect(toggle(page)).toHaveAttribute("aria-expanded", "false");
      await expect(toggle(page)).toHaveAccessibleName("Menu");
    });

    test("the button opens it, and Escape closes it and restores focus", async ({ page }) => {
      await page.goto("/");

      await toggle(page).click();
      await expect(nav(page)).toBeVisible();
      await expect(toggle(page)).toHaveAttribute("aria-expanded", "true");
      await expect(toggle(page)).toHaveAccessibleName("Close menu");

      await page.keyboard.press("Escape");
      await expect(nav(page)).toBeHidden();
      await expect(toggle(page)).toBeFocused();
    });

    test("choosing a link closes it", async ({ page }) => {
      await page.goto("/");

      await toggle(page).click();
      await nav(page).getByText("Profile").click();

      await expect(nav(page)).toBeHidden();
      await expect(toggle(page)).toHaveAttribute("aria-expanded", "false");
    });

    test("the menu button follows the button after the wordmark", async ({ page }) => {
      await page.goto("/");

      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");

      await expect(toggle(page)).toBeFocused();
    });
  });
}

test("returning to desktop width closes the menu", async ({ page }) => {
  await page.setViewportSize(MOBILE);
  await page.goto("/");

  await toggle(page).click();
  await expect(nav(page)).toBeVisible();

  await page.setViewportSize(DESKTOP);
  await expect(toggle(page)).toHaveAttribute("aria-expanded", "false");
  await expect(nav(page)).toBeVisible(); /* inline again, not via the panel */
});

test("the navigation stays reachable when the menu script does not run", async ({
  page,
  context,
}) => {
  /*
   * The stylesheet collapses the navigation only under [data-menu-ready], which
   * menu.js sets after its listeners are attached. Simulating a failure before
   * that point must leave the navigation inline rather than behind a button
   * nothing is listening to.
   */
  await context.addInitScript(() => {
    document.addEventListener = () => {
      throw new Error("listener registration failed");
    };
  });

  await page.setViewportSize(MOBILE);
  await page.goto("/");

  await expect(nav(page)).toBeVisible();
  await expect(toggle(page)).toBeHidden();
});

test.describe("with JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false, viewport: MOBILE });

  test("the navigation is inline and the menu button is not shown", async ({ page }) => {
    await page.goto("/");

    await expect(nav(page)).toBeVisible();
    await expect(toggle(page)).toBeHidden();
    await expect(nav(page).locator("a")).toHaveCount(4);
  });
});

/*
 * Colour transitions when the mode or palette changes, so the two elements
 * read below have theirs switched off first — through the CSSOM, which the
 * Content Security Policy does not police.
 *
 * Waiting it out does not work and emulating reduced motion does not either.
 * `a` inherits its colour from `body`, which transitions too, so each frame of
 * the body's 250ms change restarts the link's own 200ms one and the value
 * converges asymptotically rather than arriving. Under reduce, reset.css caps
 * the duration at 0.01ms rather than zero while `transition-property` stays at
 * its initial `all`, so a synchronous read still lands at the start of one.
 */
test.describe("colour", () => {
  test("the wordmark dot carries its own colour in every combination", async ({ page }) => {
    await page.goto("/");
    /* `body` included: the wordmark inherits its colour, so the body's own
       transition would still be in flight when the link's is not. */
    await page.evaluate(() => {
      for (const element of [document.body, ...document.querySelectorAll(".wordmark, .wordmark__dot")]) {
        (element as HTMLElement).style.transition = "none";
      }
    });

    for (const palette of ["earth", "warm"]) {
      for (const mode of ["light", "dark"]) {
        await page.evaluate(
          ([p, m]) => {
            document.documentElement.dataset.palette = p;
            document.documentElement.dataset.mode = m;
          },
          [palette, mode],
        );

        const tokens = await resolveTokens(page, ["--wordmark-dot", "--text"]);
        const dot = await page.evaluate(
          () => getComputedStyle(document.querySelector(".wordmark__dot")!).color,
        );
        const letters = await page.evaluate(
          () => getComputedStyle(document.querySelector(".wordmark")!).color,
        );

        expect(normalise(dot), `${palette} ${mode} dot`).toBe(format(tokens["--wordmark-dot"]!));
        expect(normalise(letters), `${palette} ${mode} letters`).toBe(format(tokens["--text"]!));
      }
    }
  });
});
