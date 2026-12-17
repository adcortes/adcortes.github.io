import { expect, test } from "@playwright/test";

import { contact } from "../src/content/contact";
import { experience } from "../src/content/experience";
import { profile } from "../src/content/profile";
import { footer } from "../src/content/site";
import { work } from "../src/content/work";

/*
 * Structure and accessible naming of the four content sections and the footer.
 *
 * It asserts what the markup promises rather than how it looks: the section
 * surfaces each component relies on, the headings announced without their
 * decorative number, the lists that carry an accessible name instead of a
 * visible heading, and the external-link contract. Layout lives in
 * layout.spec.ts, colour in contrast.spec.ts.
 */

/* Selected Work has no surface of its own: it sits on the page background. */
const SECTIONS = [
  { id: "profile", heading: profile.label, surface: "profile" },
  { id: "work", heading: work.label, surface: undefined },
  { id: "experience", heading: experience.label, surface: "experience" },
  { id: "contact", heading: contact.label, surface: "contact" },
] as const;

test("the four sections are present, in order, on the right surface", async ({ page }) => {
  await page.goto("/");

  const ids = await page.evaluate(() =>
    [...document.querySelectorAll("main > section")].map((section) => section.id),
  );
  expect(ids).toEqual(["top", "profile", "work", "experience", "contact"]);

  const surfaces = await page.evaluate(() =>
    [...document.querySelectorAll("main > section")].map((section) => [
      section.id,
      section.getAttribute("data-surface") ?? undefined,
    ]),
  );

  for (const section of SECTIONS) {
    expect(surfaces).toContainEqual([section.id, section.surface]);
  }
});

test("section headings announce without their number", async ({ page }) => {
  await page.goto("/");

  for (const section of SECTIONS) {
    await expect(
      page.getByRole("heading", { level: 2, name: section.heading, exact: true }),
    ).toHaveCount(1);
  }

  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(SECTIONS.length);
});

test("the Profile glance card is a named list of facts", async ({ page }) => {
  await page.goto("/");

  const glance = page.locator("#profile aside");
  await expect(glance).toHaveAccessibleName(profile.glanceLabel);
  await expect(glance.locator("dt")).toHaveText(profile.glance.map((item) => item.label));
});

test("each project is named by its title and its tag lists by their label", async ({ page }) => {
  await page.goto("/");

  const projects = page.locator("#work article");
  await expect(projects).toHaveCount(work.projects.length);

  for (const project of work.projects) {
    const article = page.locator(`#work article:has(h3#project-${project.id})`);
    await expect(article).toHaveAccessibleName(project.title);

    if (project.stack) {
      await expect(article.locator(`ul[aria-labelledby="${project.id}-stack"] li`)).toHaveText(
        project.stack,
      );
    }
    if (project.practices) {
      await expect(article.locator(`ul[aria-labelledby="${project.id}-practices"] li`)).toHaveText(
        project.practices,
      );
    }
  }
});

test("the Experience lists carry accessible names", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator(`#experience ol[aria-label="${experience.rolesLabel}"] > li`)).toHaveCount(
    experience.current.roles.length,
  );
  await expect(
    page.locator(`#experience ol[aria-label="${experience.timelineLabel}"] > li`),
  ).toHaveCount(experience.timeline.length);
});

test("contact rows are links to the real destinations", async ({ page }) => {
  await page.goto("/");

  const rows = page.locator("#contact ul li a");
  await expect(rows).toHaveCount(contact.links.length);

  for (const [index, link] of contact.links.entries()) {
    await expect(rows.nth(index)).toHaveAttribute("href", link.href!);
  }
});

test("the footer links the accessibility statement, credits and profile links", async ({
  page,
}) => {
  await page.goto("/");

  const site = page.locator("footer");
  await expect(site).toHaveAttribute("data-surface", "footer");
  await expect(site).toContainText(footer.copyright);

  /* No conformance claim here or on the page this links to. */
  await expect(site).not.toContainText(/conforms|conformant|WCAG 2.2 AA compliant/i);

  await expect(
    site.getByRole("link", { name: footer.accessibility.statementLink.label }),
  ).toHaveAttribute("href", footer.accessibility.statementLink.href!);

  await expect(site.getByRole("link", { name: /Let me know/ })).toHaveAttribute(
    "href",
    footer.accessibility.barrier.link.href!,
  );

  /* The byline also links to GitHub, so the profile links are addressed as the
     list they are rather than by name. */
  const social = site.locator("ul a");
  await expect(social).toHaveCount(footer.social.length);
  for (const [index, link] of footer.social.entries()) {
    const mark = social.nth(index);
    await expect(mark).toHaveAttribute("href", link.href!);
    await expect(mark).toHaveAccessibleName(new RegExp(`^${link.label}`));

    /* Icon-only — the one exception to pairing every icon with visible text:
       the brand mark shows and the label becomes the accessible name.
       A target with no visible text has to be sized deliberately. */
    await expect(mark.locator("> svg")).toHaveCount(1);
    /* sr-only is clipped rather than display:none, so it is measured, not
       asked whether it is visible. */
    const label = (await mark.getByText(link.label, { exact: true }).boundingBox())!;
    expect(Math.max(label.width, label.height)).toBeLessThanOrEqual(1);

    const box = (await mark.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  }
});

/* /privacy too: its Cloudflare link is the only external link the site makes
   inside running prose, where the ↗ has to sit mid-sentence. /email-foundry
   because the showcase draws one of its own, outside Link.astro. */
for (const route of ["/", "/privacy", "/email-foundry"]) {
  test(`every external link opens in a new tab and says so, twice · ${route}`, async ({ page }) => {
    await page.goto(route);

    const external = page.locator('a[target="_blank"]');
    const count = await external.count();
    expect(count).toBeGreaterThan(0);

    for (let index = 0; index < count; index += 1) {
      const link = external.nth(index);
      await expect(link).toHaveAttribute("rel", /noopener/);
      /* To assistive technology, through the accessible name. */
      await expect(link).toContainText("(opens in a new tab)");
      /* And on screen, with the ↗. Link.astro draws it as `.external-mark`
         everywhere except the contact rows, which draw one of their own at the
         right of every row — see the note in Link.astro. */
      await expect(link.locator(".external-mark, .contact__arrow")).toHaveCount(1);
    }
  });
}

test("the ↗ marks nothing that stays in this tab", async ({ page }) => {
  await page.goto("/");

  /* The navigation, the wordmark, the skip link, back to top, the contact
     email and the CV. A download or an in-page jump is not a new tab. */
  const internal = page.locator("a:not([target])");
  const count = await internal.count();
  expect(count).toBeGreaterThan(0);

  for (let index = 0; index < count; index += 1) {
    await expect(internal.nth(index).locator(".external-mark")).toHaveCount(0);
  }
});
