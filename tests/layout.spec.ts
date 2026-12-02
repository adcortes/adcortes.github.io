import { expect, test } from "@playwright/test";

/*
 * Responsive composition and document structure.
 *
 * The overflow check matters most once the design lands: a full-width
 * background wrapping an inner max-width is the classic place a horizontal
 * scrollbar appears, and it tends to appear at exactly one width. Asserting it
 * at every breakpoint is cheaper than eyeballing six.
 *
 * 320 is the WCAG 1.4.10 reflow floor; 390, 834 and 1440 are the design's
 * reference widths; 768 and 1024 are the breakpoint edges themselves.
 */

const WIDTHS = [320, 390, 768, 834, 1024, 1440];
const ROUTES = ["/"];

for (const route of ROUTES) {
  for (const width of WIDTHS) {
    test(`no horizontal overflow · ${route} · ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(route);

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        /* Name the widest offender, so a failure is actionable. */
        widest: (() => {
          let worst = { selector: "", right: 0 };
          for (const element of document.querySelectorAll("body *")) {
            const right = element.getBoundingClientRect().right;
            if (right > worst.right) {
              worst = {
                selector:
                  element.tagName.toLowerCase() +
                  (element.className && typeof element.className === "string"
                    ? `.${element.className.split(/\s+/).join(".")}`
                    : ""),
                right,
              };
            }
          }
          return worst;
        })(),
      }));

      expect(
        overflow.scrollWidth,
        `widest element ${overflow.widest.selector} reaches ` +
          `${overflow.widest.right.toFixed(1)}px`,
      ).toBeLessThanOrEqual(overflow.clientWidth);
    });
  }

  test(`document structure · ${route}`, async ({ page }) => {
    await page.goto(route);

    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

    /* No skipped levels: each heading is at most one deeper than the last. */
    const levels = await page.evaluate(() =>
      [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map((h) => Number(h.tagName[1])),
    );
    expect(levels[0]).toBe(1);
    for (let index = 1; index < levels.length; index += 1) {
      expect(levels[index]! - levels[index - 1]!).toBeLessThanOrEqual(1);
    }

    await expect(page.locator("main#content")).toHaveCount(1);
  });

  test(`skip link is first in the tab order · ${route}`, async ({ page }) => {
    await page.goto(route);

    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => ({
      text: document.activeElement?.textContent?.trim(),
      href: document.activeElement?.getAttribute("href"),
    }));

    expect(focused.href).toBe("#content");
    expect(focused.text).toBe("Skip to content");
  });
}
