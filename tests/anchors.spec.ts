import { expect, test } from "@playwright/test";

import { nav } from "../src/content/site";

/*
 * Every in-page destination resolves.
 *
 * This is the gate Phase 2.2 deferred: the four nav links pointed at sections
 * that did not exist yet, and the site must not deploy while any of them is
 * dead. It is asserted twice on purpose — explicitly for the fixed navigation,
 * whose targets are a release requirement, and then generally, so a fragment
 * added later cannot slip through unchecked.
 */

const resolves = (page: import("@playwright/test").Page, fragment: string) =>
  page.evaluate((id) => Boolean(document.getElementById(id)), fragment);

test("every navigation target exists", async ({ page }) => {
  await page.goto("/");

  for (const item of [...nav, { label: "Skip link", href: "#content" }, { label: "Wordmark", href: "#top" }]) {
    expect(
      await resolves(page, item.href.slice(1)),
      `${item.label} points at ${item.href}, which matches no element`,
    ).toBe(true);
  }
});

test("every in-page link resolves to an element", async ({ page }) => {
  await page.goto("/");

  const dead = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')]
      .map((anchor) => anchor.getAttribute("href") ?? "")
      /* A bare "#" carries no fragment: it is a placeholder, not a
         destination, and the test below is what forbids it. */
      .filter((href) => href.length > 1)
      .filter((href) => !document.getElementById(decodeURIComponent(href.slice(1)))),
  );

  expect(dead, "these fragments match no element").toEqual([]);
});

/*
 * MANDATORY BEFORE DEPLOYMENT (Phase 4).
 *
 * Four project links — Kosmos and Email Foundry, Live project and GitHub —
 * carry `href="#"` as an approved temporary review aid, so this fails today by
 * design. Confirm the real URLs (or remove the `href`, which stops the link
 * being rendered at all), then delete the `.fixme` and keep it green.
 */
test.fixme("no bare href=\"#\" placeholders remain", async ({ page }) => {
  await page.goto("/");

  const placeholders = await page.evaluate(() =>
    [...document.querySelectorAll('a[href="#"]')].map((anchor) => anchor.textContent?.trim() ?? ""),
  );

  expect(placeholders, "a link whose destination does not exist must not be a link").toEqual([]);
});
