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
 *
 * Each width runs at both ends of the text-size range. The design was verified
 * at 100% and 138%, and 138% is where overflow actually appears — type grows
 * while spacing does not, so a row that merely fits at 100% stops fitting.
 *
 * TREAT THIS AS FOUNDATIONAL COVERAGE, NOT AS AN ACCESSIBILITY VERDICT. It
 * proves no element exceeds the viewport. It says nothing about reading order,
 * focus, contrast in use, or whether the eventual layout reflows sensibly —
 * all of which need the real sections and a manual pass.
 */

const WIDTHS = [320, 390, 768, 834, 1024, 1440];
/* 1 and the maximum step of the text-size control (138%). */
const TEXT_SCALES = [1, 1.375];
const ROUTES = ["/", "/accessibility", "/privacy", "/email-foundry", "/404"];

for (const route of ROUTES) {
  for (const width of WIDTHS) {
    for (const scale of TEXT_SCALES) {
      test(`no horizontal overflow · ${route} · ${width}px · text ${Math.round(scale * 100)}%`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(route);

        /* The control itself arrives in a later increment; --ts is the token it
           will drive, and setting it through the CSSOM is exactly how it will
           do so. The CSP does not police this. */
        await page.evaluate((value) => {
          document.documentElement.style.setProperty("--ts", String(value));
        }, scale);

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
