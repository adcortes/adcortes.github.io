import { expect, test, type Page } from "@playwright/test";

/*
 * Scroll behaviour: the sticky bar, the back-to-top control and the one-time
 * reveal.
 *
 * The sticky header is what puts WCAG 2.2 SC 2.4.11 Focus Not Obscured at
 * risk, so the two assertions that matter most here are that a nav jump and a
 * keyboard focus move both land clear of the bar.
 */

const DESKTOP = { width: 1440, height: 900 };
const TABLET = { width: 834, height: 1100 };
const MOBILE = { width: 390, height: 844 };

const headerBottom = (page: Page) =>
  page.locator("[data-site-header]").evaluate((el) => el.getBoundingClientRect().bottom);

const barHeight = (page: Page) =>
  page.locator("[data-header-bar]").evaluate((el) => el.getBoundingClientRect().height);

const headerVariable = (page: Page) =>
  page.evaluate(() =>
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")),
  );

test.describe("the sticky bar", () => {
  for (const [name, viewport] of [
    ["desktop", DESKTOP],
    ["tablet", TABLET],
    ["mobile", MOBILE],
  ] as const) {
    test(`stays at the top of the viewport · ${name}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");

      const header = page.locator("[data-site-header]");
      expect(await header.evaluate((el) => getComputedStyle(el).position)).toBe("sticky");

      for (const y of [0, 600, 2400, 6000]) {
        await page.evaluate((to) => window.scrollTo(0, to), y);
        expect(
          await header.evaluate((el) => Math.round(el.getBoundingClientRect().top)),
          `at scroll ${y}`,
        ).toBe(0);
      }
    });
  }

  test("--header-h is the measured height of the bar", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");

    /* The literal in foundations.css is the 100% value and has to be right on
       its own: it is what a browser without a ResizeObserver, and a visitor
       with no scripting, both get. */
    expect(await headerVariable(page)).toBe(Math.round(await barHeight(page)));
  });

  test("--header-h follows the text-size control", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");

    /* Stepped to the top of the scale rather than counted from the configured
       start: the ceiling is a property of the scale, the start is not. */
    const increase = page.locator('[data-ts="increase"]');
    while (!(await increase.isDisabled())) await increase.click();
    await expect(page.locator('[data-ts="reset"]')).toHaveText("138%");

    await expect
      .poll(async () => await headerVariable(page))
      .toBe(Math.round(await barHeight(page)));
  });

  test("the artwork panel pins below the bar, not under it", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");

    const art = page.locator(".project__art").first();
    const project = page.locator(".project").first();
    const top = await project.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);

    await page.evaluate((to) => window.scrollTo(0, to), top + 300);
    await expect
      .poll(async () => await art.evaluate((el) => Math.round(el.getBoundingClientRect().top)))
      .toBe(Math.round((await headerVariable(page)) + 28));
  });
});

test.describe("nothing the bar covers is unreachable", () => {
  test("a nav jump lands the section heading below the bar", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");

    for (const label of ["Profile", "Work", "Experience", "Contact"]) {
      await page.locator("#primary-nav").getByRole("link", { name: label }).click();
      /* Smooth scrolling, so the landing position is polled rather than read. */
      const heading = page.locator(`#${label.toLowerCase()} h2`);
      await expect
        .poll(
          async () => {
            const top = await heading.evaluate((el) => el.getBoundingClientRect().top);
            return top >= (await headerBottom(page)) - 1;
          },
          { message: `${label} must land below the bar` },
        )
        .toBe(true);
    }
  });

  /*
   * SC 2.4.11, swept across every focusable element on the page. Tabbing
   * backwards is the direction worth sweeping: it is the one that approaches
   * each element from below, so a bar pinned to the top is what it runs into.
   *
   * This does NOT guard scroll-padding-top: Chromium's focus scrolling already
   * leaves a margin, so removing it shifts these landings ~40px and still
   * clears the bar. The back-to-top test below is what fails without it.
   *
   * Judged by hit-testing the focused element rather than by comparing it with
   * the bar's geometry, because geometry alone gives the wrong answer for the
   * skip link: it is positioned 12px from the top, inside the bar's box, but
   * its z-index puts it above the bar and it is completely visible there.
   * What the criterion actually asks is whether the element is hidden, and
   * that is what elementFromPoint answers.
   */
  test("keyboard focus is never left behind the bar", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.locator("[data-palette-toggle]").focus();

    /* Where focus currently sits, and whether anything is drawn over it. */
    const placement = () =>
      page.evaluate(() => {
        const active = document.activeElement as HTMLElement | null;
        if (!active || active === document.body) return null;
        const header = document.querySelector("[data-site-header]")!;
        /* Elements inside the bar cannot be obscured by it. */
        if (header.contains(active)) return null;

        const box = active.getBoundingClientRect();
        if (box.width === 0 && box.height === 0) return null;

        const hit = document.elementFromPoint(
          box.left + box.width / 2,
          box.top + box.height / 2,
        );

        return {
          name: active.textContent?.trim().slice(0, 30),
          visible: hit !== null && (hit === active || active.contains(hit) || hit.contains(active)),
          onScreen: box.bottom > 0 && box.top < window.innerHeight,
          covering: hit === header || header.contains(hit),
        };
      });

    let checked = 0;
    for (let step = 0; step < 40; step += 1) {
      await page.keyboard.press("Shift+Tab");

      /* Focus moves synchronously with the key press, so whether this element
         is judged at all is settled here — unlike where it sits. */
      const focused = await placement();
      if (!focused) continue;

      /*
       * The assertion itself is polled, as in the nav-jump test above — never a
       * wait for scrolling to stop. Stillness cannot tell "the smooth scroll
       * has not started" from "it has finished", and the start is ~20-35ms
       * after the key press, so a stillness check can read a pre-scroll
       * position and fail an element that does come to rest perfectly visible.
       *
       * This condition depends on page state, not on animation timing: false
       * while the scroll is pending or in flight, and never satisfied by an
       * element that stays behind the bar.
       */
      await expect
        .poll(placement, {
          message: `${focused.name} never came to rest clear of the bar`,
          timeout: 10_000,
        })
        .toMatchObject({ onScreen: true, covering: false, visible: true });

      checked += 1;
    }

    /* The sweep has to have judged something, or it proves nothing. */
    expect(checked).toBeGreaterThan(15);
  });
});

test.describe("the back-to-top control", () => {
  test("appears once the masthead has gone, and points at it", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");

    const control = page.locator("[data-back-to-top]");
    await expect(control).toBeHidden();

    await page.evaluate(() => window.scrollTo(0, 3000));
    await expect(control).toBeVisible();
    await expect(control).toHaveAttribute("href", "#top");
    await expect(control).toHaveAccessibleName("Back to top");

    /* 44px, per the touch-target rule: it carries no visible text to enlarge
       it. */
    const box = (await control.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(control).toBeHidden();
  });

  test("is out of the tab order while hidden", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");

    const focusable = () =>
      page.evaluate(
        () => document.querySelector("[data-back-to-top]")!.getClientRects().length > 0,
      );

    expect(await focusable()).toBe(false);
    await page.evaluate(() => window.scrollTo(0, 3000));
    await expect.poll(focusable).toBe(true);
  });

  /*
   * Activating it is a fragment navigation, and that is what moves focus: the
   * browser focuses #top because the masthead carries tabindex="-1". Without
   * that attribute focus is reset to the document, so a keyboard visitor who
   * asks to go back to the top arrives with no place in the page at all.
   */
  test("activating it moves focus to the top of the page, not to the document", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, 3000));

    const control = page.locator("[data-back-to-top]");
    await expect(control).toBeVisible();
    await control.focus();
    await page.keyboard.press("Enter");

    await expect.poll(async () => await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.locator("#top")).toBeFocused();
    await expect(control).toBeHidden();

    /* The next tab stop is the one after the masthead, not the top of the
       document all over again. */
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
  });

  /*
   * The other way it can be hidden while focused: tabbed to, then scrolled
   * away from without being activated. Hiding it then would drop focus to the
   * document, so it waits to be blurred.
   */
  test("it is not hidden out from under focus", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, 3000));

    const control = page.locator("[data-back-to-top]");
    await expect(control).toBeVisible();
    await control.focus();

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(async () => await page.evaluate(() => window.scrollY)).toBe(0);

    await expect(control).toBeVisible();
    await expect(control).toBeFocused();

    await page.locator("h1").evaluate((heading) => {
      heading.setAttribute("tabindex", "-1");
      (heading as HTMLElement).focus();
    });
    await expect(control).toBeHidden();
  });

  test("steps aside while the palette popover is open", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, 3000));

    const control = page.locator("[data-back-to-top]");
    await expect(control).toBeVisible();

    await page.locator("[data-palette-toggle]").click();
    await expect(control).toBeHidden();

    await page.keyboard.press("Escape");
    await expect(control).toBeVisible();
  });
});

test.describe("scroll reveal", () => {
  test("every block is revealed by the time it has been scrolled past", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");

    await expect(page.locator("html")).toHaveAttribute("data-reveal", "");
    const total = await page.locator(".reveal").count();
    expect(total).toBeGreaterThan(10);

    const height = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y <= height; y += 400) {
      await page.evaluate((to) => window.scrollTo(0, to), y);
      await page.waitForTimeout(40);
    }

    await expect.poll(() => page.locator(".reveal:not([data-revealed])").count()).toBe(0);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("there is no hidden state at all", async ({ page }) => {
      await page.setViewportSize(DESKTOP);
      await page.goto("/");

      /* Not "hidden, then transitioned instantly": the flag is never set, so
         the rule that hides anything never matches. */
      await expect(page.locator("html")).not.toHaveAttribute("data-reveal");

      const opacities = await page.evaluate(() =>
        [...document.querySelectorAll(".reveal")].map((el) => getComputedStyle(el).opacity),
      );
      expect(new Set(opacities)).toEqual(new Set(["1"]));
    });
  });

  test("content is visible when the reveal never initializes", async ({ page, context }) => {
    /*
     * The failure that matters. If anything throws between the pre-paint flag
     * and the observer, or the observer is simply unavailable, nothing may be
     * left invisible.
     */
    await context.addInitScript(() => {
      Object.defineProperty(window, "IntersectionObserver", {
        configurable: true,
        get() {
          throw new Error("no observer here");
        },
      });
    });

    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await page.setViewportSize(DESKTOP);
    await page.goto("/");

    await expect(page.locator("html")).not.toHaveAttribute("data-reveal");
    const opacities = await page.evaluate(() =>
      [...document.querySelectorAll(".reveal")].map((el) => getComputedStyle(el).opacity),
    );
    expect(new Set(opacities)).toEqual(new Set(["1"]));
    expect(errors, errors.join(" | ")).toEqual([]);
  });

  test.describe("with JavaScript disabled", () => {
    test.use({ javaScriptEnabled: false });

    test("every block is visible and the page still scrolls", async ({ page }) => {
      await page.setViewportSize(DESKTOP);
      await page.goto("/");

      await expect(page.locator("html")).not.toHaveAttribute("data-reveal");
      for (const selector of [".profile__body", ".glance", ".project", ".earlier", ".role"]) {
        await expect(page.locator(selector).first(), selector).toBeVisible();
      }
    });
  });
});

test.describe("the menu panel inside the sticky bar", () => {
  test("stays within the viewport at the largest text size", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto("/");

    const increase = page.locator('[data-ts="increase"]');
    /* The pill is inside the panel on mobile, so the menu opens first. */
    await page.locator("[data-menu-toggle]").click();
    /* Stepped to the top of the scale rather than counted from the configured
       start: the ceiling is a property of the scale, the start is not. */
    while (!(await increase.isDisabled())) await increase.click();
    await expect(page.locator('[data-ts="reset"]')).toHaveText("138%");

    const bar = page.locator("[data-header-bar]");
    const box = (await bar.boundingBox())!;
    expect(box.height).toBeLessThanOrEqual(MOBILE.height);

    /* The last link has to be reachable, which means the panel scrolls rather
       than overflowing off the bottom of the screen. */
    expect(await bar.evaluate((el) => getComputedStyle(el).overflowY)).toBe("auto");
    const last = page.locator("#primary-nav a").last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeVisible();
  });

  test("the text-size pill moves into the panel on mobile only", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto("/");

    /* One instance of the control, wherever it is drawn. */
    await expect(page.locator('[data-ts="reset"]')).toHaveCount(1);
    await expect(page.locator('[data-ts="reset"]')).toBeHidden();
    await expect(page.locator("[data-mode-toggle]")).toBeVisible();

    await page.locator("[data-menu-toggle]").click();
    await expect(page.locator('[data-ts="reset"]')).toBeVisible();
    /* The label the pill only needs when it stands alone. */
    await expect(page.locator(".control-row__label")).toBeVisible();

    await page.setViewportSize(TABLET);
    await expect(page.locator('[data-ts="reset"]')).toBeVisible();
    await expect(page.locator(".control-row__label")).toBeHidden();
  });
});
