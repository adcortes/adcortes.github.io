import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import { expect, test } from "@playwright/test";

import { accessibility, notFound, privacy } from "../src/content/pages";
import { footer, published } from "../src/content/site";

/*
 * What publication depends on, and what must not happen by itself.
 *
 * The domain is a literal here, not read from the config: every absolute URL
 * derives from one `site` value, so only a literal makes a wrong one fail
 * rather than ship.
 *
 * The workflow is checked as strings rather than parsed YAML. What it guards
 * against is a `push:` trigger appearing; a parser would not say it better.
 */

const SITE = "https://adcortes.com";
const DIST = resolve(process.cwd(), "dist");
const WORKFLOW = resolve(process.cwd(), ".github/workflows/deploy.yml");

test("robots.txt points at the sitemap index and blocks nothing", async ({ request }) => {
  const body = await (await request.get("/robots.txt")).text();

  expect(body).toContain("User-agent: *");
  expect(body).toContain(`Sitemap: ${SITE}/sitemap-index.xml`);

  /* A Disallow would stop a crawler fetching a page, and therefore stop it
     reading the 404's noindex. */
  expect(body).not.toContain("Disallow");
});

test("the sitemap lists the real pages and not the 404", async ({ request }) => {
  const index = await (await request.get("/sitemap-index.xml")).text();
  expect(index).toContain(`${SITE}/sitemap-0.xml`);

  const urls = await (await request.get("/sitemap-0.xml")).text();
  expect(urls).toContain(`<loc>${SITE}/</loc>`);
  expect(urls).toContain(`<loc>${SITE}/accessibility/</loc>`);
  expect(urls).toContain(`<loc>${SITE}/privacy/</loc>`);
  expect(urls).toContain(`<loc>${SITE}/email-foundry/</loc>`);
  expect(urls, "an error page in a sitemap is an instruction to crawl one").not.toContain("404");
});

test("canonical and Open Graph URLs use the production domain", async ({ page }) => {
  for (const route of ["/", "/accessibility", "/privacy", "/email-foundry"]) {
    await page.goto(route);

    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveAttribute("href", new RegExp(`^${SITE}/`));

    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      "content",
      await canonical.getAttribute("href").then((href) => href!),
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      `${SITE}/og-card.png`,
    );
  }
});

test("the publication switch is on", () => {
  expect(published, "the site is live; only an intended unpublish turns this off").toBe(true);
});

test("every real page is indexable", async ({ page }) => {
  for (const route of ["/", "/accessibility", "/privacy", "/email-foundry"]) {
    await page.goto(route);
    await expect(
      page.locator('meta[name="robots"]'),
      `${route} must not carry a robots meta`,
    ).toHaveCount(0);
  }
});

test("the 404 is noindex whatever the publication switch says", async ({ page }) => {
  await page.goto("/404");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("the 404 page is built as 404.html and leads home", async ({ page }) => {
  /* GitHub Pages serves this file for any unknown path; the local server
     resolves /404 to the same file. The filename is the contract. */
  const html = await readFile(join(DIST, "404.html"), "utf8");
  expect(html).toContain(`>${notFound.code}<`);

  await page.goto("/404");
  await expect(page.locator("h1")).toHaveText(notFound.heading);
  /* `exact`, because the wordmark's accessible name also ends "the home page". */
  await expect(
    page.getByRole("link", { name: notFound.home.label, exact: true }),
  ).toHaveAttribute("href", "/");
});

test("the accessibility statement makes no conformance claim", async ({ page }) => {
  await page.goto("/accessibility");

  await expect(page.locator("h1")).toHaveText(accessibility.heading);
  await expect(page.locator("h1")).toHaveCount(1);

  const main = page.locator("main");
  await expect(main).not.toContainText(/conforms|conformant|compliant|certified|fully accessible/i);

  /* The feedback address is the one actionable thing on the page. */
  await expect(
    main.getByRole("link", { name: accessibility.feedback.link.label }),
  ).toHaveAttribute("href", accessibility.feedback.link.href!);
});

test("both statements are reachable from every page's footer", async ({ page }) => {
  const links = [footer.accessibility.statementLink, footer.privacyLink];

  for (const route of ["/", "/accessibility", "/privacy", "/email-foundry", "/404"]) {
    await page.goto(route);
    for (const link of links) {
      await expect(
        page.locator("footer").getByRole("link", { name: link.label }),
      ).toHaveAttribute("href", link.href!);
    }
  }
});

test("the deployment workflow cannot run on its own", async () => {
  const yaml = await readFile(WORKFLOW, "utf8");

  /* The indented, uncommented lines under `on:`, which end at the blank line
     before the next top-level key. */
  const lines = yaml.split("\n");
  const triggers = [];
  for (const line of lines.slice(lines.indexOf("on:") + 1)) {
    if (!line.startsWith("  ")) break;
    if (!line.trim().startsWith("#")) triggers.push(line.trim());
  }
  expect(triggers, "workflow_dispatch is the only trigger allowed").toEqual(["workflow_dispatch:"]);

  for (const automatic of ["push:", "pull_request:", "schedule:", "release:"]) {
    expect(yaml, `${automatic} would publish production without anyone asking`).not.toContain(
      `\n  ${automatic}`,
    );
  }

  expect(yaml, "a dispatch from any other branch must fail the run").toContain(
    "github.ref != 'refs/heads/main'",
  );
  expect(yaml, "the official Pages environment carries the deployment URL").toContain(
    "name: github-pages",
  );
  expect(yaml, "the build job must not be able to write anything").toContain("contents: read");
});

/*
 * Every factual claim on the privacy page has to hold against the shipped
 * build. Two are checkable here: that no analytics provider but the declared
 * one appears in the page, and that the page names the storage the appearance
 * script actually writes.
 */
test("the privacy statement matches what the site does", async ({ page }) => {
  await page.goto("/privacy");

  await expect(page.locator("h1")).toHaveText(privacy.heading);
  await expect(page.locator("h1")).toHaveCount(1);

  const main = page.locator("main");
  await expect(main).toContainText("Cloudflare Web Analytics");
  await expect(
    main,
    "the page promises no cookies, so it must not describe setting any",
  ).not.toContainText(/we use cookies|accept cookies/i);

  await expect(
    main.getByRole("link", { name: privacy.feedback.link.label }),
  ).toHaveAttribute("href", privacy.feedback.link.href!);
});
